"""Export router."""

from typing import Literal

import matplotlib.pyplot as plt
from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

from ..services.export_service import ExportService

router = APIRouter()

class ExportPngRequest(BaseModel):
    svg_data: str
    dpi: int = Field(default=300, ge=72, le=600)

@router.post("/png")
def export_png(request: ExportPngRequest):
    """Accepts SVG string and DPI, returns PNG image."""
    try:
        png_data = ExportService.svg_to_png(request.svg_data, request.dpi)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except (SyntaxError, ValueError) as error:  # Broken XML raises a SyntaxError in Python.
        raise HTTPException(status_code=400, detail="The SVG could not be read.") from error
    return Response(content=png_data, media_type="image/png")


class RenderFigureRequest(BaseModel):
    chart_type: Literal["grouped_bar", "trend", "heatmap"]
    data: dict
    format: Literal["png", "pdf", "svg", "eps"] = "png"
    dpi: int = Field(default=300, ge=72, le=600)
    font_size: int = Field(default=16, ge=8, le=48)
    axes_linewidth: float = Field(default=2.5, ge=0.5, le=10.0)


class GenerateScriptRequest(BaseModel):
    chart_type: Literal["grouped_bar", "trend", "heatmap"]
    data: dict
    font_size: int = Field(default=16, ge=8, le=48)
    axes_linewidth: float = Field(default=2.5, ge=0.5, le=10.0)


@router.post("/render-figure")
def render_figure(request: RenderFigureRequest):
    """Renders a publication-ready figure via Python Matplotlib engine in worker threadpool."""
    from ..services.figure_engine import FigureEngineService, FigureStyle

    fig = None
    try:
        style = FigureStyle(
            font_size=request.font_size,
            axes_linewidth=request.axes_linewidth
        )

        with FigureEngineService.publication_context(style):
            raw_figsize = request.data.get("figsize", (10, 6))
            if isinstance(raw_figsize, (list, tuple)) and len(raw_figsize) == 2:
                try:
                    figsize = (
                        max(2.0, min(30.0, float(raw_figsize[0]))),
                        max(2.0, min(30.0, float(raw_figsize[1])))
                    )
                except (ValueError, TypeError):
                    figsize = (10.0, 6.0)
            else:
                figsize = (10.0, 6.0)

            fig, axes = FigureEngineService.create_subplots(figsize=figsize)
            ax = axes[0]

            if request.chart_type == "grouped_bar":
                FigureEngineService.make_grouped_bar(
                    ax=ax,
                    categories=request.data.get("categories", []),
                    series=request.data.get("series", []),
                    labels=request.data.get("labels", []),
                    ylabel=str(request.data.get("ylabel", "Value")),
                    annotate=bool(request.data.get("annotate", False))
                )
            elif request.chart_type == "trend":
                FigureEngineService.make_trend(
                    ax=ax,
                    x=request.data.get("x", []),
                    y_series=request.data.get("y_series", []),
                    labels=request.data.get("labels", []),
                    ylabel=str(request.data.get("ylabel", "Value")),
                    xlabel=str(request.data.get("xlabel", "")) if request.data.get("xlabel") else None
                )
            elif request.chart_type == "heatmap":
                FigureEngineService.make_heatmap(
                    ax=ax,
                    matrix=request.data.get("matrix", []),
                    x_labels=request.data.get("x_labels"),
                    y_labels=request.data.get("y_labels"),
                    cbar_label=str(request.data.get("cbar_label", "")) if request.data.get("cbar_label") else None,
                    annotate=bool(request.data.get("annotate", False))
                )

            media_types = {
                "png": "image/png",
                "pdf": "application/pdf",
                "svg": "image/svg+xml",
                "eps": "application/postscript"
            }
            media_type = media_types.get(request.format, "application/octet-stream")

            image_bytes = FigureEngineService.finalize_figure(
                fig=fig,
                format=request.format,
                dpi=request.dpi,
                close=False
            )
            return Response(content=image_bytes, media_type=media_type)
    except (TypeError, ValueError) as error:
        raise HTTPException(status_code=400, detail=f"The figure data is not valid: {error}") from error
    finally:
        if fig is not None:
            plt.close(fig)


@router.post("/generate-script")
def generate_script(request: GenerateScriptRequest):
    """Generates standalone Python code reproducing the figure."""
    from ..services.figure_engine import FigureEngineService, FigureStyle

    try:
        style = FigureStyle(
            font_size=request.font_size,
            axes_linewidth=request.axes_linewidth
        )
        code = FigureEngineService.generate_reproducible_script(
            chart_type=request.chart_type,
            data=request.data,
            style=style
        )
        return {
            "code": code,
            "filename": f"render_{request.chart_type}.py",
            "chart_type": request.chart_type
        }
    except (TypeError, ValueError) as error:
        raise HTTPException(status_code=400, detail=f"The figure data is not valid: {error}") from error

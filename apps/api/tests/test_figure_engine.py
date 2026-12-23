"""Unit tests for FigureEngineService and export endpoints."""

import io
import matplotlib.pyplot as plt
from fastapi.testclient import TestClient

from app.main import app
from app.services.figure_engine import FigureEngineService, FigureStyle, PALETTE


client = TestClient(app)


def test_apply_publication_style():
    """Verify publication rcParams application."""
    style = FigureStyle(font_size=20, axes_linewidth=3.0)
    FigureEngineService.apply_publication_style(style)

    assert plt.rcParams["font.size"] == 20
    assert plt.rcParams["axes.linewidth"] == 3.0
    assert plt.rcParams["axes.spines.top"] is False
    assert plt.rcParams["axes.spines.right"] is False
    assert plt.rcParams["svg.fonttype"] == "none"
    assert plt.rcParams["legend.frameon"] is False


def test_make_grouped_bar_and_finalize_png_pdf():
    """Test grouped bar creation and export to PNG and PDF."""
    FigureEngineService.apply_publication_style()
    fig, axes = FigureEngineService.create_subplots(figsize=(8, 5))
    ax = axes[0]

    categories = ["Metric 1", "Metric 2", "Metric 3"]
    series = [
        [0.85, 0.90, 0.78],
        [0.80, 0.85, 0.72]
    ]
    labels = ["Proposed Method", "Baseline"]

    bars = FigureEngineService.make_grouped_bar(
        ax=ax,
        categories=categories,
        series=series,
        labels=labels,
        ylabel="Accuracy",
        annotate=True
    )
    assert bars is not None

    # Test PNG export (PNG magic bytes: \x89PNG\r\n\x1a\n)
    png_bytes = FigureEngineService.finalize_figure(fig, format="png", dpi=150, close=False)
    assert len(png_bytes) > 1000
    assert png_bytes.startswith(b"\x89PNG")

    # Test PDF export (%PDF magic bytes)
    pdf_bytes = FigureEngineService.finalize_figure(fig, format="pdf", close=True)
    assert len(pdf_bytes) > 500
    assert pdf_bytes.startswith(b"%PDF")


def test_make_trend_and_heatmap():
    """Test trend plotting with shadow bands and heatmap matrix rendering."""
    FigureEngineService.apply_publication_style()
    fig, axes = FigureEngineService.create_subplots(1, 2, figsize=(12, 5))

    # Trend
    FigureEngineService.make_trend(
        ax=axes[0],
        x=["T1", "T2", "T3", "T4"],
        y_series=[[1.2, 2.5, 3.1, 4.0]],
        labels=["Response Curve"],
        ylabel="Score",
        show_shadow=True
    )

    # Heatmap
    FigureEngineService.make_heatmap(
        ax=axes[1],
        matrix=[[1.0, 0.5], [0.5, 1.0]],
        x_labels=["A", "B"],
        y_labels=["A", "B"],
        cbar_label="Correlation",
        annotate=True
    )

    png_bytes = FigureEngineService.finalize_figure(fig, format="png", dpi=100)
    assert len(png_bytes) > 1000


def test_generate_reproducible_script():
    """Verify script generator outputs valid Python syntax."""
    data = {
        "categories": ["A", "B", "C"],
        "series": [[10, 20, 15], [8, 18, 12]],
        "labels": ["Ours", "Baseline"],
        "ylabel": "Performance",
        "figsize": [9, 5]
    }
    script = FigureEngineService.generate_reproducible_script("grouped_bar", data)
    assert "import matplotlib.pyplot as plt" in script
    assert "plt.savefig" in script

    # Verify code compiles cleanly
    compiled = compile(script, "<test_script>", "exec")
    assert compiled is not None


def test_api_render_figure_endpoint():
    """Test POST /api/export/render-figure endpoint."""
    payload = {
        "chart_type": "grouped_bar",
        "data": {
            "categories": ["Method A", "Method B"],
            "series": [[0.95, 0.88], [0.89, 0.82]],
            "labels": ["Cohort 1", "Cohort 2"],
            "ylabel": "AUC",
            "annotate": True
        },
        "format": "png",
        "dpi": 150
    }
    response = client.post("/api/export/render-figure", json=payload)
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    assert response.content.startswith(b"\x89PNG")


def test_api_generate_script_endpoint():
    """Test POST /api/export/generate-script endpoint."""
    payload = {
        "chart_type": "trend",
        "data": {
            "x": [1, 2, 3, 4],
            "y_series": [[0.1, 0.3, 0.6, 0.9]],
            "labels": ["Model A"],
            "ylabel": "Loss"
        }
    }
    response = client.post("/api/export/generate-script", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "code" in data
    assert data["filename"] == "render_trend.py"


def test_trend_validation_empty_and_mismatched():
    """Verify make_trend raises ValueError on empty or mismatched inputs."""
    fig, axes = FigureEngineService.create_subplots()
    ax = axes[0]
    import pytest

    # Empty inputs
    with pytest.raises(ValueError, match="must not be empty"):
        FigureEngineService.make_trend(ax=ax, x=[], y_series=[], labels=[])

    # Mismatched lengths
    with pytest.raises(ValueError, match="must have the same length"):
        FigureEngineService.make_trend(ax=ax, x=[1, 2, 3], y_series=[[10, 20]], labels=["L1"])
    plt.close(fig)


def test_script_generation_injection_safety_and_heatmap():
    """Verify script generator escapes malicious strings and supports heatmap."""
    # Test malicious injection payload in ylabel
    malicious_data = {
        "categories": ["A", "B"],
        "series": [[1, 2]],
        "labels": ["Ours"],
        "ylabel": 'Malicious"\nimport sys; sys.exit(99)\n#',
        "figsize": ["bad", "size"]
    }
    script = FigureEngineService.generate_reproducible_script("grouped_bar", malicious_data)
    # Ensure it compiles without executing injected code
    compiled = compile(script, "<test_injection>", "exec")
    assert compiled is not None

    # Test heatmap script generation
    heatmap_data = {
        "matrix": [[1.0, 2.0], [3.0, 4.0]],
        "x_labels": ["C1", "C2"],
        "y_labels": ["R1", "R2"],
        "cbar_label": "Score",
        "annotate": True
    }
    hm_script = FigureEngineService.generate_reproducible_script("heatmap", heatmap_data)
    assert "imshow" in hm_script
    assert "cbar" in hm_script
    compiled_hm = compile(hm_script, "<test_hm>", "exec")
    assert compiled_hm is not None

    # Unsupported chart type
    import pytest
    with pytest.raises(ValueError, match="Unsupported chart_type"):
        FigureEngineService.generate_reproducible_script("unknown_type", {})


def test_api_render_figure_validation_limits():
    """Test API rejects out-of-bounds DPI and invalid chart types with 422."""
    # Out of bounds DPI (> 600)
    bad_dpi_payload = {
        "chart_type": "grouped_bar",
        "data": {"categories": ["A"], "series": [[1]], "labels": ["L"]},
        "dpi": 50000
    }
    res = client.post("/api/export/render-figure", json=bad_dpi_payload)
    assert res.status_code == 422

    # Invalid chart_type
    bad_type_payload = {
        "chart_type": "malicious_type",
        "data": {}
    }
    res = client.post("/api/export/render-figure", json=bad_type_payload)
    assert res.status_code == 422


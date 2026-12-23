"""Figure Engine Service.

Implements the scientific-figure-making specification for publication-ready
figures derived from top AI venue standards (NeurIPS, ICML, Nature MI).
Reference: .agents/skills/scientific-figure-making/references/api.md
"""

from dataclasses import dataclass
import io
import json
from typing import Any, Dict, List, Optional, Tuple, Union

import matplotlib
matplotlib.use("Agg")  # Non-interactive headless backend for server execution
import matplotlib.pyplot as plt
import numpy as np

# Semantic publication color palette
PALETTE = {
    "blue_main": "#0F4D92",
    "blue_secondary": "#3775BA",
    "green_1": "#DDF3DE",
    "green_2": "#AADCA9",
    "green_3": "#8BCF8B",
    "red_1": "#F6CFCB",
    "red_2": "#E9A6A1",
    "red_strong": "#B64342",
    "neutral": "#CFCECE",
    "highlight": "#FFD700",
    "teal": "#42949E",
    "violet": "#9A4D8E",
    "charcoal": "#272727",
}

DEFAULT_COLORS = [
    PALETTE["blue_main"],
    PALETTE["green_3"],
    PALETTE["red_strong"],
    PALETTE["teal"],
    PALETTE["violet"],
    PALETTE["neutral"],
]


@dataclass(frozen=True)
class FigureStyle:
    """Figure typography and stroke settings."""
    font_size: int = 16
    axes_linewidth: float = 2.5
    use_tex: bool = False
    font_family: Tuple[str, ...] = ("DejaVu Sans", "Helvetica", "Arial", "sans-serif")


class FigureEngineService:
    """Service for rendering publication-grade scientific figures and scripts."""

    @staticmethod
    def get_publication_rc_params(style: Optional[FigureStyle] = None) -> Dict[str, Any]:
        """Returns publication rcParams dict."""
        s = style or FigureStyle()
        return {
            "font.family": list(s.font_family),
            "font.size": s.font_size,
            "axes.linewidth": s.axes_linewidth,
            "axes.spines.right": False,
            "axes.spines.top": False,
            "axes.edgecolor": PALETTE["charcoal"],
            "text.color": PALETTE["charcoal"],
            "axes.labelcolor": PALETTE["charcoal"],
            "xtick.color": PALETTE["charcoal"],
            "ytick.color": PALETTE["charcoal"],
            "svg.fonttype": "none",  # Preserves editable text in vector exports
            "text.usetex": s.use_tex,
            "legend.frameon": False,
        }

    @classmethod
    def apply_publication_style(cls, style: Optional[FigureStyle] = None) -> None:
        """Applies publication rcParams globally to matplotlib."""
        plt.rcParams.update(cls.get_publication_rc_params(style))

    @classmethod
    def publication_context(cls, style: Optional[FigureStyle] = None):
        """Context manager for thread-safe temporary rcParams application."""
        return matplotlib.rc_context(cls.get_publication_rc_params(style))

    @staticmethod
    def create_subplots(
        nrows: int = 1,
        ncols: int = 1,
        figsize: Optional[Tuple[float, float]] = None,
        **kwargs
    ) -> Tuple[plt.Figure, np.ndarray]:
        """Creates figure and returns flattened array of Axes."""
        fig, axes = plt.subplots(nrows, ncols, figsize=figsize, **kwargs)
        if isinstance(axes, np.ndarray):
            flat_axes = axes.flatten()
        elif isinstance(axes, (list, tuple)):
            flat_axes = np.array(axes)
        else:
            flat_axes = np.array([axes])
        return fig, flat_axes

    @staticmethod
    def annotate_bars(
        ax: plt.Axes,
        bars: Any,
        fmt: str = "{:.2f}",
        fontsize: int = 10,
        padding: float = 3.0
    ) -> None:
        """Annotates value labels on top of bar containers."""
        for bar in bars:
            height = bar.get_height()
            ax.annotate(
                fmt.format(height),
                xy=(bar.get_x() + bar.get_width() / 2, height),
                xytext=(0, padding),
                textcoords="offset points",
                ha="center",
                va="bottom",
                fontsize=fontsize,
                color=PALETTE["charcoal"]
            )

    @classmethod
    def make_grouped_bar(
        cls,
        ax: plt.Axes,
        categories: List[str],
        series: List[List[float]],
        labels: List[str],
        ylabel: str = "Value",
        colors: Optional[List[str]] = None,
        annotate: bool = False
    ) -> Any:
        """Renders grouped bar charts."""
        n_series = len(series)
        n_cats = len(categories)
        if n_series == 0 or n_cats == 0:
            raise ValueError("Categories and series must not be empty.")

        for s in series:
            if len(s) != n_cats:
                raise ValueError("All series must have the same length as categories.")

        width = 0.8 / n_series
        x = np.arange(n_cats)
        palette_colors = colors or DEFAULT_COLORS

        last_bars = None
        for i, (s_data, label) in enumerate(zip(series, labels)):
            offset = (i - (n_series - 1) / 2) * width
            col = palette_colors[i % len(palette_colors)]
            bars = ax.bar(
                x + offset,
                s_data,
                width,
                label=label,
                color=col,
                edgecolor=PALETTE["charcoal"],
                linewidth=1.2,
                zorder=3
            )
            last_bars = bars
            if annotate:
                cls.annotate_bars(ax, bars)

        ax.set_xticks(x)
        ax.set_xticklabels(categories)
        ax.set_ylabel(ylabel)
        ax.grid(axis="y", linestyle="--", alpha=0.3, zorder=0)
        ax.legend()
        return last_bars

    @classmethod
    def make_trend(
        cls,
        ax: plt.Axes,
        x: List[Union[int, float, str]],
        y_series: List[List[float]],
        labels: List[str],
        colors: Optional[List[str]] = None,
        ylabel: Optional[str] = None,
        xlabel: Optional[str] = None,
        show_shadow: bool = True
    ) -> None:
        """Plots trend lines with optional uncertainty bands."""
        if not x or not y_series:
            raise ValueError("x and y_series must not be empty.")
        for s in y_series:
            if len(s) != len(x):
                raise ValueError("Each series in y_series must have the same length as x.")

        palette_colors = colors or DEFAULT_COLORS
        x_arr = np.arange(len(x)) if isinstance(x[0], str) else np.array(x)

        for i, (y_data, label) in enumerate(zip(y_series, labels)):
            y_arr = np.array(y_data, dtype=float)
            col = palette_colors[i % len(palette_colors)]
            ax.plot(
                x_arr,
                y_arr,
                label=label,
                color=col,
                linewidth=2.5,
                marker="o",
                markersize=6,
                zorder=3
            )
            if show_shadow:
                spread = np.std(y_arr) * 0.15 if len(y_arr) > 1 else y_arr * 0.05
                ax.fill_between(
                    x_arr,
                    y_arr - spread,
                    y_arr + spread,
                    color=col,
                    alpha=0.15,
                    zorder=2
                )

        if isinstance(x[0], str):
            ax.set_xticks(x_arr)
            ax.set_xticklabels(x)
        if xlabel:
            ax.set_xlabel(xlabel)
        if ylabel:
            ax.set_ylabel(ylabel)
        ax.grid(axis="y", linestyle="--", alpha=0.3, zorder=0)
        ax.legend()

    @classmethod
    def make_heatmap(
        cls,
        ax: plt.Axes,
        matrix: List[List[float]],
        x_labels: Optional[List[str]] = None,
        y_labels: Optional[List[str]] = None,
        cmap: str = "Blues",
        cbar_label: Optional[str] = None,
        annotate: bool = False
    ) -> Any:
        """Renders a 2D heatmap."""
        data = np.array(matrix, dtype=float)
        im = ax.imshow(data, cmap=cmap, aspect="auto", interpolation="nearest")

        if x_labels:
            ax.set_xticks(np.arange(len(x_labels)))
            ax.set_xticklabels(x_labels, rotation=45, ha="right")
        if y_labels:
            ax.set_yticks(np.arange(len(y_labels)))
            ax.set_yticklabels(y_labels)

        if annotate:
            for i in range(data.shape[0]):
                for j in range(data.shape[1]):
                    val = data[i, j]
                    ax.text(
                        j, i, f"{val:.2f}",
                        ha="center", va="center",
                        color="white" if val > (data.max() + data.min()) / 2 else PALETTE["charcoal"],
                        fontsize=9
                    )

        cbar = ax.figure.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
        if cbar_label:
            cbar.set_label(cbar_label)
        return im

    @staticmethod
    def finalize_figure(
        fig: plt.Figure,
        format: str = "png",
        dpi: int = 300,
        close: bool = True,
        pad: float = 0.05
    ) -> bytes:
        """Exports figure to in-memory bytes and closes figure."""
        try:
            fig.tight_layout(pad=pad)
            buf = io.BytesIO()
            fig.savefig(buf, format=format, dpi=dpi, bbox_inches="tight")
            buf.seek(0)
            return buf.read()
        finally:
            if close:
                plt.close(fig)

    @classmethod
    def generate_reproducible_script(
        cls,
        chart_type: str,
        data: Dict[str, Any],
        style: Optional[FigureStyle] = None
    ) -> str:
        """Generates standalone publication-ready Python script."""
        s = style or FigureStyle()
        code = f'''\"\"\"
Publication Figure Generator (Figurism Engine)
Rendered with scientific-figure-making standards.
\"\"\"

import matplotlib.pyplot as plt
import numpy as np

# Style Configuration
PALETTE = {json.dumps(PALETTE, indent=4)}
DEFAULT_COLORS = [PALETTE["blue_main"], PALETTE["green_3"], PALETTE["red_strong"], PALETTE["teal"], PALETTE["violet"]]

plt.rcParams.update({{
    "font.family": {list(s.font_family)},
    "font.size": {s.font_size},
    "axes.linewidth": {s.axes_linewidth},
    "axes.spines.right": False,
    "axes.spines.top": False,
    "svg.fonttype": "none",
    "legend.frameon": False,
}})

'''
        raw_figsize = data.get("figsize", (10, 6))
        if isinstance(raw_figsize, (list, tuple)) and len(raw_figsize) == 2:
            try:
                w = max(2.0, min(30.0, float(raw_figsize[0])))
                h = max(2.0, min(30.0, float(raw_figsize[1])))
                figsize = (w, h)
            except (ValueError, TypeError):
                figsize = (10.0, 6.0)
        else:
            figsize = (10.0, 6.0)

        ylabel_str = json.dumps(str(data.get("ylabel", "Value")))
        xlabel_str = json.dumps(str(data.get("xlabel", "")))

        if chart_type == "grouped_bar":
            code += f'''categories = {json.dumps(data.get("categories", []))}
series = {json.dumps(data.get("series", []))}
labels = {json.dumps(data.get("labels", []))}
ylabel = {ylabel_str}

fig, ax = plt.subplots(figsize={figsize})
n_series = len(series)
width = 0.8 / n_series
x = np.arange(len(categories))

for i, (s_data, label) in enumerate(zip(series, labels)):
    offset = (i - (n_series - 1) / 2) * width
    ax.bar(
        x + offset, s_data, width,
        label=label,
        color=DEFAULT_COLORS[i % len(DEFAULT_COLORS)],
        edgecolor="#272727",
        linewidth=1.2,
        zorder=3
    )

ax.set_xticks(x)
ax.set_xticklabels(categories)
ax.set_ylabel(ylabel)
ax.grid(axis="y", linestyle="--", alpha=0.3, zorder=0)
ax.legend()

fig.tight_layout(pad=0.05)
plt.savefig("publication_figure.pdf", format="pdf", dpi=300, bbox_inches="tight")
plt.savefig("publication_figure.png", format="png", dpi=300, bbox_inches="tight")
plt.show()
'''
        elif chart_type == "trend":
            code += f'''x = {json.dumps(data.get("x", []))}
y_series = {json.dumps(data.get("y_series", []))}
labels = {json.dumps(data.get("labels", []))}
ylabel = {ylabel_str}
xlabel = {xlabel_str}

fig, ax = plt.subplots(figsize={figsize})
x_arr = np.arange(len(x)) if isinstance(x[0], str) else np.array(x)

for i, (y_data, label) in enumerate(zip(y_series, labels)):
    y_arr = np.array(y_data)
    col = DEFAULT_COLORS[i % len(DEFAULT_COLORS)]
    ax.plot(x_arr, y_arr, label=label, color=col, linewidth=2.5, marker="o", zorder=3)
    spread = np.std(y_arr) * 0.15 if len(y_arr) > 1 else y_arr * 0.05
    ax.fill_between(x_arr, y_arr - spread, y_arr + spread, color=col, alpha=0.15, zorder=2)

if isinstance(x[0], str):
    ax.set_xticks(x_arr)
    ax.set_xticklabels(x)
if xlabel:
    ax.set_xlabel(xlabel)
ax.set_ylabel(ylabel)
ax.grid(axis="y", linestyle="--", alpha=0.3, zorder=0)
ax.legend()

fig.tight_layout(pad=0.05)
plt.savefig("publication_trend.pdf", format="pdf", dpi=300, bbox_inches="tight")
plt.savefig("publication_trend.png", format="png", dpi=300, bbox_inches="tight")
plt.show()
'''
        elif chart_type == "heatmap":
            cbar_str = json.dumps(str(data.get("cbar_label", ""))) if data.get("cbar_label") else "None"
            code += f'''matrix = {json.dumps(data.get("matrix", []))}
x_labels = {json.dumps(data.get("x_labels"))}
y_labels = {json.dumps(data.get("y_labels"))}
cbar_label = {cbar_str}
annotate = {json.dumps(bool(data.get("annotate", False)))}

fig, ax = plt.subplots(figsize={figsize})
data_arr = np.array(matrix, dtype=float)
im = ax.imshow(data_arr, cmap="Blues", aspect="auto", interpolation="nearest")

if x_labels:
    ax.set_xticks(np.arange(len(x_labels)))
    ax.set_xticklabels(x_labels, rotation=45, ha="right")
if y_labels:
    ax.set_yticks(np.arange(len(y_labels)))
    ax.set_yticklabels(y_labels)

if annotate:
    for i in range(data_arr.shape[0]):
        for j in range(data_arr.shape[1]):
            val = data_arr[i, j]
            ax.text(
                j, i, f"{{val:.2f}}",
                ha="center", va="center",
                color="white" if val > (data_arr.max() + data_arr.min()) / 2 else "#272727",
                fontsize=9
            )

cbar = fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
if cbar_label:
    cbar.set_label(cbar_label)

fig.tight_layout(pad=0.05)
plt.savefig("publication_heatmap.pdf", format="pdf", dpi=300, bbox_inches="tight")
plt.savefig("publication_heatmap.png", format="png", dpi=300, bbox_inches="tight")
plt.show()
'''
        else:
            raise ValueError(f"Unsupported chart_type for script generation: {chart_type}")

        return code

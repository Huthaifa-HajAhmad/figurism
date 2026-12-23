"""Tests for how the API answers to good and bad input."""

import sys
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app
from app.services.export_service import ExportService
from app.services.figure_engine import FigureEngineService

client = TestClient(app)


def cluster(**changes):
    body = {
        "matrix": [[1.0, 2.0], [3.0, 5.0]],
        "row_names": ["r1", "r2"],
        "col_names": ["c1", "c2"],
        "method": "average",
    }
    return client.post("/api/analysis/cluster", json={**body, **changes})


def test_trend_shows_only_the_data_and_no_invented_uncertainty():
    _, axes = FigureEngineService.create_subplots()
    FigureEngineService.make_trend(axes[0], x=[1, 2, 3], y_series=[[1, 5, 9]], labels=["a"])
    assert len(axes[0].collections) == 0
    data = {"x": [1, 2], "y_series": [[1, 2]], "labels": ["a"]}
    assert "fill_between" not in FigureEngineService.generate_reproducible_script("trend", data)


def test_wrong_figure_data_is_reported_as_the_fault_of_the_request():
    body = {"chart_type": "grouped_bar", "data": {"categories": ["a", "b"], "series": [[1]], "labels": ["s"]}}
    response = client.post("/api/export/render-figure", json=body)
    assert response.status_code == 400
    assert "same length" in response.json()["detail"]


def test_profile_reads_tab_separated_files():
    file = ("genes.tsv", b"gene\tnote\nTP53\ta,b\nMDM2\tc\n", "text/tab-separated-values")
    response = client.post("/api/analysis/profile", files={"file": file})
    assert [column["name"] for column in response.json()["columns"]] == ["gene", "note"]


def test_ward_clustering_with_another_distance_is_refused():
    """Ward is only defined for Euclidean distances. Changing the choice silently would falsify the methods section."""
    response = cluster(method="ward", metric="correlation")
    assert response.status_code == 422
    assert "euclidean" in response.text


def test_labels_must_fit_the_matrix():
    assert cluster(row_names=["r1"]).status_code == 422
    assert cluster(matrix=[[1.0, 2.0], [3.0]]).status_code == 422


def test_rows_without_variation_give_a_clear_message():
    response = cluster(metric="correlation", matrix=[[1.0, 1.0], [3.0, 5.0]])
    assert response.status_code == 400
    assert "variation" in response.json()["detail"]


def test_png_has_the_pixels_that_the_resolution_asks_for(monkeypatch):
    calls = []
    fake = SimpleNamespace(svg2png=lambda **options: calls.append(options) or b"png")
    monkeypatch.setitem(sys.modules, "cairosvg", fake)
    ExportService.svg_to_png("<svg/>", dpi=288)
    # An SVG file counts 96 pixels for each inch, so 288 DPI needs three times as many.
    assert calls[0]["scale"] == 3


def test_settings_accept_an_env_file_that_the_web_app_also_uses(tmp_path):
    env = tmp_path / ".env"
    env.write_text("FASTAPI_URL=http://localhost:8000\n")
    assert Settings(_env_file=env).cors_origins == ["http://localhost:3000"]

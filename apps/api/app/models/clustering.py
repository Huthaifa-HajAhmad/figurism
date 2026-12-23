"""Pydantic models for hierarchical clustering."""

from typing import Literal

from pydantic import BaseModel, Field, model_validator


class ClusteringRequest(BaseModel):
    matrix: list[list[float]] = Field(..., description="2D matrix of shape (n_rows, n_cols)")
    row_names: list[str] = Field(..., description="Row labels/identifiers")
    col_names: list[str] = Field(..., description="Column labels/identifiers")
    metric: Literal["euclidean", "correlation", "cosine", "cityblock"] = "euclidean"
    method: Literal["ward", "average", "complete", "single"] = "ward"
    cluster_rows: bool = True
    cluster_cols: bool = True

    @model_validator(mode="after")
    def check_input(self) -> "ClusteringRequest":
        if len(self.matrix) != len(self.row_names):
            raise ValueError("The matrix needs one row for each row name.")
        if any(len(row) != len(self.col_names) for row in self.matrix):
            raise ValueError("Each row of the matrix needs one value for each column name.")
        if self.method == "ward" and self.metric != "euclidean":
            raise ValueError('The method "ward" works only with the metric "euclidean".')
        return self

class DendrogramSegment(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float

class ClusteringResponse(BaseModel):
    row_order: list[int]
    col_order: list[int]
    row_labels_ordered: list[str]
    col_labels_ordered: list[str]
    row_dendrogram: list[DendrogramSegment] = Field(default_factory=list)
    col_dendrogram: list[DendrogramSegment] = Field(default_factory=list)

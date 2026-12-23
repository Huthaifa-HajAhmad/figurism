"""Pydantic models for hierarchical clustering."""

from typing import Literal
from pydantic import BaseModel, Field

class ClusteringRequest(BaseModel):
    matrix: list[list[float]] = Field(..., description="2D matrix of shape (n_rows, n_cols)")
    row_names: list[str] = Field(..., description="Row labels/identifiers")
    col_names: list[str] = Field(..., description="Column labels/identifiers")
    metric: Literal["euclidean", "correlation", "cosine", "cityblock"] = "euclidean"
    method: Literal["ward", "average", "complete", "single"] = "ward"
    cluster_rows: bool = True
    cluster_cols: bool = True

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

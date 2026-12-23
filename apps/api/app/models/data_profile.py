"""Data profile models."""

from typing import Any

from pydantic import BaseModel


class ColumnProfile(BaseModel):
    """Profile of a single column in a dataset."""
    name: str
    inferred_type: str
    unique_count: int
    null_count: int
    min: float | None = None
    max: float | None = None
    mean: float | None = None
    sample_values: list[Any]

class DataProfile(BaseModel):
    """Profile of a complete dataset."""
    columns: list[ColumnProfile]
    row_count: int
    file_name: str

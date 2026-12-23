"""Data profile models."""

from pydantic import BaseModel
from typing import List, Any, Optional

class ColumnProfile(BaseModel):
    """Profile of a single column in a dataset."""
    name: str
    inferred_type: str
    unique_count: int
    null_count: int
    min: Optional[float] = None
    max: Optional[float] = None
    mean: Optional[float] = None
    sample_values: List[Any]

class DataProfile(BaseModel):
    """Profile of a complete dataset."""
    columns: List[ColumnProfile]
    row_count: int
    file_name: str

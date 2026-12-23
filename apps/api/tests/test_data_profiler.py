"""Tests for the data profiler service."""

import pandas as pd

from app.services.data_profiler import DataProfiler


def test_profile_simple_dataframe():
    """Test profiling a simple DataFrame with numerical and categorical columns."""
    data = {
        "id": [1, 2, 3],
        "category": ["A", "B", "A"],
        "value": [10.5, 20.1, 15.3]
    }
    df = pd.DataFrame(data)
    
    profile = DataProfiler.profile(df)
    
    assert profile["row_count"] == 3
    assert len(profile["columns"]) == 3
    
    # Check id column
    id_col = next(c for c in profile["columns"] if c["name"] == "id")
    assert "int" in id_col["inferred_type"]
    assert id_col["unique_count"] == 3
    
    # Check category column
    cat_col = next(c for c in profile["columns"] if c["name"] == "category")
    assert "object" in cat_col["inferred_type"] or "str" in cat_col["inferred_type"]
    assert cat_col["unique_count"] == 2
    
    # Check value column
    val_col = next(c for c in profile["columns"] if c["name"] == "value")
    assert "float" in val_col["inferred_type"]
    assert val_col["mean"] == (10.5 + 20.1 + 15.3) / 3

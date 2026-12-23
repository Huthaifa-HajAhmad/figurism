"""Data profiler service."""

import pandas as pd
from typing import Dict, Any

class DataProfiler:
    """Service to profile pandas DataFrames."""

    @staticmethod
    def profile(df: pd.DataFrame) -> Dict[str, Any]:
        """Profiles the given DataFrame.
        
        Args:
            df: The pandas DataFrame to profile.
            
        Returns:
            A dictionary containing row count, column types, and summary statistics.
        """
        profile_data = {
            "row_count": len(df),
            "columns": []
        }
        
        for col in df.columns:
            col_data = df[col]
            dtype = str(col_data.dtype)
            col_profile = {
                "name": str(col),
                "inferred_type": dtype,
                "unique_count": int(col_data.nunique()),
                "null_count": int(col_data.isna().sum())
            }
            
            if pd.api.types.is_numeric_dtype(col_data):
                col_profile["min"] = float(col_data.min()) if not pd.isna(col_data.min()) else None
                col_profile["max"] = float(col_data.max()) if not pd.isna(col_data.max()) else None
                col_profile["mean"] = float(col_data.mean()) if not pd.isna(col_data.mean()) else None
            
            # Get up to 5 non-null sample values
            sample = col_data.dropna().head(5).tolist()
            col_profile["sample_values"] = sample
            
            profile_data["columns"].append(col_profile)
            
        return profile_data

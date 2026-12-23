"""Utilities for detecting genomic identifiers."""

import re
import pandas as pd
from typing import List

def is_gene_symbol(value: str) -> bool:
    """Checks if a string looks like a gene symbol.
    
    Args:
        value: The string to check.
        
    Returns:
        True if it resembles a gene symbol, False otherwise.
    """
    if not isinstance(value, str):
        return False
    # Basic check for gene symbols (uppercase letters and numbers)
    return bool(re.match(r'^[A-Z][A-Z0-9-]{1,10}$', value))

def is_rsid(value: str) -> bool:
    """Checks if a string is a valid dbSNP rsID.
    
    Args:
        value: The string to check.
        
    Returns:
        True if it is an rsID, False otherwise.
    """
    if not isinstance(value, str):
        return False
    return bool(re.match(r'^rs\d+$', value))

def detect_genomic_columns(df: pd.DataFrame) -> List[str]:
    """Detects columns that likely contain genomic identifiers.
    
    Args:
        df: The DataFrame to analyze.
        
    Returns:
        List of column names containing genomic identifiers.
    """
    genomic_cols = []
    
    for col in df.columns:
        if df[col].dtype == object or pd.api.types.is_string_dtype(df[col]):
            sample = df[col].dropna().head(20).astype(str)
            if sample.empty:
                continue
                
            # Check if majority are rsIDs
            if sample.apply(is_rsid).mean() > 0.8:
                genomic_cols.append(str(col))
            # Check if majority are gene symbols
            elif sample.apply(is_gene_symbol).mean() > 0.8:
                genomic_cols.append(str(col))
                
    return genomic_cols

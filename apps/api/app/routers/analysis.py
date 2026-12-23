"""Analysis router."""

import io
import pandas as pd
from fastapi import APIRouter, UploadFile, File, HTTPException
from ..models.data_profile import DataProfile, ColumnProfile
from ..models.clustering import ClusteringRequest, ClusteringResponse
from ..services.data_profiler import DataProfiler
from ..services.clustering_service import ClusteringService
from ..utils.genomic_ids import detect_genomic_columns

router = APIRouter()

@router.post("/profile", response_model=DataProfile)
async def profile_data(file: UploadFile = File(...)):
    """Accepts a CSV/TSV file upload, performs statistical profiling and genomic ID detection."""
    try:
        contents = await file.read()
        
        # Try parsing as CSV, then TSV fallback
        try:
            df = pd.read_csv(io.BytesIO(contents))
        except Exception:
            df = pd.read_csv(io.BytesIO(contents), sep="\t")

        raw_profile = DataProfiler.profile(df)
        genomic_cols = set(detect_genomic_columns(df))

        columns = []
        for col in raw_profile["columns"]:
            inferred_type = col["inferred_type"]
            if col["name"] in genomic_cols:
                inferred_type = "genomic_id"

            columns.append(
                ColumnProfile(
                    name=col["name"],
                    inferred_type=inferred_type,
                    unique_count=col["unique_count"],
                    null_count=col["null_count"],
                    min=col.get("min"),
                    max=col.get("max"),
                    mean=col.get("mean"),
                    sample_values=col.get("sample_values", [])
                )
            )

        return DataProfile(
            columns=columns,
            row_count=raw_profile["row_count"],
            file_name=file.filename or "uploaded_data"
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to profile dataset: {str(e)}")

@router.post("/cluster", response_model=ClusteringResponse)
async def cluster_matrix_data(request: ClusteringRequest):
    """Performs hierarchical clustering on a numeric matrix and returns leaf order + dendrograms."""
    try:
        return ClusteringService.cluster_matrix(request)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Clustering failed: {str(e)}")

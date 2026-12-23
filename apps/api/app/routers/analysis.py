"""Analysis router."""

import io
from typing import Annotated

import pandas as pd
from fastapi import APIRouter, File, HTTPException, UploadFile

from ..models.clustering import ClusteringRequest, ClusteringResponse
from ..models.data_profile import ColumnProfile, DataProfile
from ..services.clustering_service import ClusteringService
from ..services.data_profiler import DataProfiler
from ..utils.genomic_ids import detect_genomic_columns

router = APIRouter()

MAX_UPLOAD_BYTES = 50 * 1024 * 1024


@router.post("/profile", response_model=DataProfile)
def profile_data(file: Annotated[UploadFile, File()]):
    """Accepts a CSV/TSV file upload, performs statistical profiling and genomic ID detection."""
    if file.size and file.size > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The file is larger than 50 MB.")

    contents = file.file.read()
    separator = "\t" if b"\t" in contents.split(b"\n", 1)[0] else ","
    try:
        df = pd.read_csv(io.BytesIO(contents), sep=separator)
    except ValueError as error:  # pandas uses it for empty, broken and wrongly encoded files.
        raise HTTPException(status_code=400, detail=f"The file could not be read: {error}") from error

    raw_profile = DataProfiler.profile(df)
    genomic_columns = set(detect_genomic_columns(df))
    columns = [
        ColumnProfile(**{**column, **({"inferred_type": "genomic_id"} if column["name"] in genomic_columns else {})})
        for column in raw_profile["columns"]
    ]
    return DataProfile(
        columns=columns,
        row_count=raw_profile["row_count"],
        file_name=file.filename or "uploaded_data"
    )


@router.post("/cluster", response_model=ClusteringResponse)
def cluster_matrix_data(request: ClusteringRequest):
    """Performs hierarchical clustering on a numeric matrix and returns leaf order + dendrograms."""
    try:
        return ClusteringService.cluster_matrix(request)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

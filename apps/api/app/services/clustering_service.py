"""Hierarchical clustering service using scipy."""

import numpy as np
from scipy.cluster.hierarchy import dendrogram, leaves_list, linkage
from scipy.spatial.distance import pdist

from ..models.clustering import ClusteringRequest, ClusteringResponse, DendrogramSegment


class ClusteringService:
    """Performs hierarchical clustering and calculates dendrogram coordinates."""

    @staticmethod
    def cluster_matrix(req: ClusteringRequest) -> ClusteringResponse:
        data = np.array(req.matrix, dtype=float)
        n_rows, n_cols = data.shape

        row_order = list(range(n_rows))
        col_order = list(range(n_cols))
        row_segments: list[DendrogramSegment] = []
        col_segments: list[DendrogramSegment] = []

        if req.cluster_rows and n_rows > 1:
            dists = ClusteringService._distances(data, req.metric)
            Z_row = linkage(dists, method=req.method)
            row_order = [int(x) for x in leaves_list(Z_row)]
            row_dend = dendrogram(Z_row, no_plot=True)
            row_segments = ClusteringService._extract_segments(row_dend, n_rows)

        if req.cluster_cols and n_cols > 1:
            data_T = data.T
            dists_col = ClusteringService._distances(data_T, req.metric)
            Z_col = linkage(dists_col, method=req.method)
            col_order = [int(x) for x in leaves_list(Z_col)]
            col_dend = dendrogram(Z_col, no_plot=True)
            col_segments = ClusteringService._extract_segments(col_dend, n_cols)

        row_labels_ordered = [req.row_names[i] for i in row_order]
        col_labels_ordered = [req.col_names[j] for j in col_order]

        return ClusteringResponse(
            row_order=row_order,
            col_order=col_order,
            row_labels_ordered=row_labels_ordered,
            col_labels_ordered=col_labels_ordered,
            row_dendrogram=row_segments,
            col_dendrogram=col_segments,
        )

    @staticmethod
    def _distances(data: np.ndarray, metric: str) -> np.ndarray:
        distances = pdist(data, metric=metric)
        # A row in which all values are equal has no correlation with other rows (division by zero).
        if not np.isfinite(distances).all():
            raise ValueError(f'The metric "{metric}" needs variation in every row and column.')
        return distances

    @staticmethod
    def _extract_segments(dend_dict: dict, n_leaves: int) -> list[DendrogramSegment]:
        segments: list[DendrogramSegment] = []
        icoord = dend_dict.get("icoord", [])
        dcoord = dend_dict.get("dcoord", [])
        if not icoord or not dcoord:
            return segments

        all_d = [y for ys in dcoord for y in ys]
        max_d = max(all_d) if all_d and max(all_d) > 0 else 1.0
        max_i = float(10 * n_leaves) if n_leaves > 0 else 1.0

        for xs, ys in zip(icoord, dcoord):
            norm_xs = [float(x) / max_i for x in xs]
            norm_ys = [float(y) / max_d for y in ys]
            for k in range(3):
                segments.append(
                    DendrogramSegment(
                        x1=norm_xs[k],
                        y1=norm_ys[k],
                        x2=norm_xs[k + 1],
                        y2=norm_ys[k + 1],
                    )
                )
        return segments

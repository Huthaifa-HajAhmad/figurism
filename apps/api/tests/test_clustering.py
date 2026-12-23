"""Tests for hierarchical clustering service using unittest and pytest."""

import unittest

from app.models.clustering import ClusteringRequest
from app.services.clustering_service import ClusteringService


class TestClusteringService(unittest.TestCase):
    def test_hierarchical_clustering_basic(self):
        """Test clustering on a small 3x3 matrix."""
        matrix = [
            [1.0, 2.0, 1.5],
            [10.0, 11.0, 10.5],
            [1.2, 1.9, 1.4],
        ]
        row_names = ["GeneA", "GeneB", "GeneC"]
        col_names = ["Sample1", "Sample2", "Sample3"]

        req = ClusteringRequest(
            matrix=matrix,
            row_names=row_names,
            col_names=col_names,
            method="average",
            cluster_rows=True,
            cluster_cols=True,
        )

        res = ClusteringService.cluster_matrix(req)

        self.assertEqual(len(res.row_order), 3)
        self.assertEqual(len(res.col_order), 3)
        self.assertEqual(len(res.row_labels_ordered), 3)
        self.assertEqual(len(res.col_labels_ordered), 3)

        # GeneA and GeneC are very close, GeneB is far
        # So GeneA and GeneC must be adjacent in row_order
        idx_a = res.row_labels_ordered.index("GeneA")
        idx_c = res.row_labels_ordered.index("GeneC")
        self.assertEqual(abs(idx_a - idx_c), 1)

        # Segments should be generated for dendrograms
        self.assertGreater(len(res.row_dendrogram), 0)
        self.assertGreater(len(res.col_dendrogram), 0)

        # Segments should have normalized coordinates within [0, 1]
        for seg in res.row_dendrogram:
            self.assertTrue(0.0 <= seg.x1 <= 1.0)
            self.assertTrue(0.0 <= seg.y1 <= 1.0)
            self.assertTrue(0.0 <= seg.x2 <= 1.0)
            self.assertTrue(0.0 <= seg.y2 <= 1.0)

    def test_clustering_rows_only(self):
        """Test clustering when only cluster_rows is enabled."""
        matrix = [
            [1.0, 2.0],
            [3.0, 4.0],
        ]
        req = ClusteringRequest(
            matrix=matrix,
            row_names=["R1", "R2"],
            col_names=["C1", "C2"],
            cluster_rows=True,
            cluster_cols=False,
        )

        res = ClusteringService.cluster_matrix(req)
        self.assertEqual(res.col_order, [0, 1])
        self.assertEqual(res.col_labels_ordered, ["C1", "C2"])
        self.assertEqual(len(res.col_dendrogram), 0)
        self.assertGreater(len(res.row_dendrogram), 0)

if __name__ == "__main__":
    unittest.main()

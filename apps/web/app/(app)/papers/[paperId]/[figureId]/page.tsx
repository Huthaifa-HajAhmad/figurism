import { PaperPage } from "@/components/papers/PaperPage";

export default async function PaperFigurePage({ params }: { params: Promise<{ paperId: string; figureId: string }> }) {
  const { paperId, figureId } = await params;
  // With another key, React starts the page again and nothing of the last paper stays.
  return <PaperPage key={paperId} paperId={paperId} figureId={figureId} />;
}

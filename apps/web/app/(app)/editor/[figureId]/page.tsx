import React from "react";
import EditorClient from "../EditorClient";

interface FigureEditorPageProps {
  params: Promise<{ figureId: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

export default async function FigureEditorPage({ params, searchParams }: FigureEditorPageProps) {
  const [{ figureId }, { page }] = await Promise.all([params, searchParams]);
  // With another key, React starts the editor again and nothing of the last figure stays.
  return <EditorClient key={figureId} figureId={figureId} pageId={[page].flat()[0]} />;
}

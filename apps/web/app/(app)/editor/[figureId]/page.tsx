import React from "react";
import EditorClient from "../EditorClient";

export default async function FigureEditorPage({ params }: { params: Promise<{ figureId: string }> }) {
  const { figureId } = await params;
  // With another key, React starts the editor again and nothing of the last figure stays.
  return <EditorClient key={figureId} figureId={figureId} />;
}

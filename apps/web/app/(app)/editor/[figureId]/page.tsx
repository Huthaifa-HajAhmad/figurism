import React from "react";
import EditorClient from "../EditorClient";

export default async function FigureEditorPage({ params }: { params: Promise<{ figureId: string }> }) {
  const { figureId } = await params;
  return <EditorClient figureId={figureId} />;
}

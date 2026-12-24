import React from "react";
import Link from "next/link";
import { Copy, Trash2 } from "lucide-react";
import { ChartRenderer } from "@/components/charts/ChartRenderer";
import { JOURNAL_PRESETS } from "@/components/editor/journal-presets";
import { IconButton } from "@/components/ui/IconButton";
import type { SavedFigure } from "@/lib/figures/types";
import { TemplateRegistry } from "@/lib/templates/registry";

/** A small picture does not need all rows of a large table. */
const PREVIEW_ROWS = 30;

/** The first rows as objects with the column names as keys, which is what a chart reads. */
function previewRows({ dataSnapshot }: SavedFigure): Record<string, unknown>[] {
  if (!dataSnapshot?.headers || !dataSnapshot.rows) return [];
  return dataSnapshot.rows
    .slice(0, PREVIEW_ROWS)
    .map((row) => Object.fromEntries(dataSnapshot.headers.map((header, index) => [header, row[index]])));
}

function Preview({ figure }: { figure: SavedFigure }) {
  const data = previewRows(figure);
  if (data.length === 0) return <span className="text-sm text-text-secondary">Figure Canvas</span>;
  return (
    <div className="scale-[0.45] pointer-events-none origin-center">
      <ChartRenderer
        templateId={figure.templateId}
        data={data}
        config={{
          title: figure.title,
          mappings: figure.editorState?.columnMappings || {},
          canvasData: figure.dataSnapshot?.canvasData,
        }}
        styles={figure.editorState?.styles || { fontSize: 12 }}
        journalPreset={figure.journalPreset}
        width={460}
        height={260}
      />
    </div>
  );
}

interface FigureCardProps {
  figure: SavedFigure;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function FigureCard({ figure, onDuplicate, onDelete }: FigureCardProps) {
  const chartName = TemplateRegistry.getById(figure.templateId)?.name ?? figure.templateId;
  const journal = JOURNAL_PRESETS.find((preset) => preset.value === figure.journalPreset)?.label ?? figure.journalPreset;

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-border bg-surface-elevated transition-colors focus-within:border-accent hover:border-accent">
      <Link
        href={`/editor/${figure.id}`}
        aria-label={`Open ${figure.title || "Untitled Figure"}`}
        className="flex aspect-video items-center justify-center overflow-hidden bg-desk"
      >
        <Preview figure={figure} />
      </Link>
      <div className="flex flex-1 flex-col justify-between gap-2 p-4 pb-2">
        <div>
          <h2 className="text-base font-semibold line-clamp-1">
            <Link href={`/editor/${figure.id}`} className="hover:text-accent">{figure.title || "Untitled Figure"}</Link>
          </h2>
          <p className="text-xs text-text-secondary">{chartName}</p>
          <p className="text-xs text-text-secondary">{journal}</p>
        </div>
        <div className="flex items-center justify-between text-xs text-text-secondary">
          <span>{new Date(figure.updatedAt).toLocaleDateString()}</span>
          <div className="flex">
            <IconButton label="Duplicate figure" onClick={onDuplicate}><Copy className="w-4 h-4" /></IconButton>
            <IconButton label="Delete figure" isDanger onClick={onDelete}><Trash2 className="w-4 h-4" /></IconButton>
          </div>
        </div>
      </div>
    </article>
  );
}

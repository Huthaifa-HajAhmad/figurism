import React from 'react';
import { Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { describeAnnotation } from '../../annotation-factory';
import { Panel, PanelHeader } from '../../fields/Panel';
import type { FigureEditor } from '../../useFigureEditor';

type AnnotationListProps = Pick<FigureEditor, 'annotations' | 'removeAnnotation' | 'clearAnnotations'>;

export function AnnotationList({ annotations, removeAnnotation, clearAnnotations }: AnnotationListProps) {
  return (
    <Panel>
      <PanelHeader title={`Active Annotations (${annotations.length})`}>
        <Button variant="quiet" onClick={clearAnnotations}>Clear All</Button>
      </PanelHeader>
      <div className="max-h-48 divide-y divide-border overflow-y-auto">
        {annotations.map((annotation) => (
          <div
            key={annotation.id}
            className="flex items-center justify-between gap-2 py-1 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Badge className="capitalize">{annotation.type}</Badge>
              <span className="truncate">{describeAnnotation(annotation)}</span>
            </div>
            <IconButton label="Delete annotation" isDanger onClick={() => removeAnnotation(annotation.id)}>
              <Trash2 className="w-4 h-4" />
            </IconButton>
          </div>
        ))}
      </div>
    </Panel>
  );
}

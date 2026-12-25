import { useRef, useSyncExternalStore } from 'react';
import type { ColumnProfile } from '@/lib/parser/types';
import {
  forgetColumn, isRemembered, onRememberedChange, readRemembered, readStoredNames, rememberColumns, type ColumnPick,
} from '@/lib/templates/remembered-columns';
import type { TemplateConfig } from '@/lib/templates/schema';
import { allSlots } from '@/lib/templates/slots';

interface ColumnMemory {
  template?: TemplateConfig;
  columns: ColumnProfile[];
  mappings: Record<string, string>;
  /** False for example data, which has no names of the user. */
  isOwnTable: boolean;
  /** A name that could be a person is not kept before the user decided about it. */
  isPersonalDataReviewed: boolean;
  setColumnMapping: (slot: string, column: string) => void;
}

/** Learns the names of columns that the user corrects by hand, and says which columns come from earlier figures. */
export function useColumnMemory({ template, columns, mappings, isOwnTable, isPersonalDataReviewed, setColumnMapping }: ColumnMemory) {
  /** What the user chose since the figure was opened. It is not drawn, so it needs no React state. */
  const picks = useRef<ColumnPick[]>([]);
  // The list is in the browser and not in React. The page draws again when its text changes.
  useSyncExternalStore(onRememberedChange, readStoredNames, () => '');

  const dropPick = (slot: string) => {
    picks.current = picks.current.filter(({ chart, role }) => chart !== template?.id || role !== slot);
  };

  return {
    setColumnMapping: (slot: string, column: string) => {
      dropPick(slot);
      if (template) picks.current.push({ chart: template.id, role: slot, column });
      setColumnMapping(slot, column);
    },
    /** Learns from a finished figure. Each choice counts once, so a name that the user forgets later stays forgotten. */
    keepColumnNames: () => {
      if (!template || !isOwnTable || !isPersonalDataReviewed) return;
      rememberColumns(template, columns, mappings, picks.current);
      picks.current = [];
    },
    /** The roles whose column is on the list. */
    rememberedSlots: template && isOwnTable
      ? allSlots(template).filter(({ name }) => mappings[name] && isRemembered(readRemembered(), template, name, mappings[name]))
      : [],
    forgetColumnName: (slot: string) => {
      dropPick(slot);
      if (template) forgetColumn(template, slot, mappings[slot]);
    },
  };
}

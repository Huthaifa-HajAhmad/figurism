import { create } from 'zustand';
import { ParsedData, ColumnType } from '@/lib/parser/types';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { detectPii } from '@/lib/pii/detector';
import { DRAWING_TEXT, scanDrawing } from '@/lib/pii/drawing';
import { PiiMatch, PiiScanResult } from '@/lib/pii/types';
import { stripPii } from '@/lib/pii/stripper';

interface DataState {
  parsedData: ParsedData | null;
  /** All sheets of an Excel file with more than one sheet, so that the user can change to another one. */
  sheets: ParsedData[];
  piiScanResult: PiiScanResult | null;
  isPiiStripped: boolean;
  isLoading: boolean;
  error: string | null;
  /** Replaces the current dataset and looks for personal data in the new one. */
  loadData: (data: ParsedData, sheets?: ParsedData[]) => void;
  /** Opens the table of a saved figure. The scan runs again unless the user already decided about its findings. */
  openSavedData: (data: ParsedData, isReviewed: boolean) => void;
  updateColumnType: (columnIndex: number, newType: ColumnType) => void;
  setPiiScanResult: (result: PiiScanResult) => void;
  /** Strips the given findings. Without an argument it strips everything that was found. */
  applyPiiStripping: (matches?: PiiMatch[]) => void;
  resetData: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useDataStore = create<DataState>((set, get) => ({
  parsedData: null,
  sheets: [],
  piiScanResult: null,
  isPiiStripped: false,
  isLoading: false,
  error: null,
  loadData: (data, sheets = []) => {
    if (data.rows.length === 0) {
      set({ parsedData: null, sheets, piiScanResult: null, error: 'This table has no rows below its column names.' });
      return;
    }
    const scan = detectPii(data.headers, data.rows);
    const matches = [...scan.matches, ...scanDrawing(data.canvasData)];
    set({
      parsedData: data,
      sheets,
      piiScanResult: matches.length > 0 ? { ...scan, hasPii: true, matches } : null,
      isPiiStripped: false,
      error: null,
    });
  },
  openSavedData: (data, isReviewed) => {
    get().loadData(data);
    if (isReviewed) set({ piiScanResult: null });
  },
  updateColumnType: (columnIndex, newType) => {
    const { parsedData } = get();
    if (parsedData && parsedData.columns[columnIndex]) {
      const newColumns = [...parsedData.columns];
      newColumns[columnIndex] = { ...newColumns[columnIndex], inferredType: newType };
      set({ parsedData: { ...parsedData, columns: newColumns } });
    }
  },
  setPiiScanResult: (result) => set({ piiScanResult: result }),
  applyPiiStripping: (selected) => {
    const { parsedData, piiScanResult } = get();
    if (!parsedData || !piiScanResult) return;

    const matches = selected ?? piiScanResult.matches;
    const { headers, rows } = stripPii(
      parsedData.headers,
      parsedData.rows,
      matches.filter((match) => match.columnIndex !== DRAWING_TEXT)
    );
    const strippedColumns = new Set(matches.map((match) => match.columnIndex));
    // A column profile holds example values, so profiles of stripped columns are made again.
    const newProfiles = inferColumnTypes(headers, rows);

    set({
      parsedData: {
        ...parsedData,
        headers,
        rows,
        columns: parsedData.columns.map((column, i) => (strippedColumns.has(i) ? newProfiles[i] : column)),
        // The original drawing of a pedigree file repeats names and birth dates.
        // Without it, the pedigree is drawn again from the stripped table.
        canvasData: matches.length > 0 ? undefined : parsedData.canvasData,
      },
      isPiiStripped: matches.length === piiScanResult.matches.length,
      piiScanResult: null,
    });
  },
  resetData: () => set({
    parsedData: null,
    sheets: [],
    piiScanResult: null,
    isPiiStripped: false,
    error: null,
  }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error, isLoading: false }),
}));

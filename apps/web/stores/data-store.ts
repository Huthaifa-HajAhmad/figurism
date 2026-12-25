import { create } from 'zustand';
import { ParsedData, ColumnType } from '@/lib/parser/types';
import { inferColumnTypes } from '@/lib/parser/column-inference';
import { detectPii } from '@/lib/pii/detector';
import { DRAWING_TEXT, scanDrawing, textsOfDrawing } from '@/lib/pii/drawing';
import { findReplacedValues, type ReplacedValues } from '@/lib/pii/replaced-values';
import { COLUMN_NAMES } from '@/lib/pii/person-names';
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
  /** Replaces the current dataset and looks for personal data in the new one, unless the user already decided about it. */
  loadData: (data: ParsedData, sheets?: ParsedData[]) => void;
  /** Puts another table in the place of the open one, also in the list of sheets, so that it is still there when the user comes back. */
  replaceTable: (table: ParsedData) => void;
  updateColumnType: (columnIndex: number, newType: ColumnType) => void;
  /** The user wants to keep the values that were found. */
  keepPersonalData: () => void;
  /**
   * Strips the given findings. Without an argument it strips everything that was found.
   * Returns the removed values, because annotations of the figure can repeat them.
   */
  applyPiiStripping: (matches?: PiiMatch[]) => ReplacedValues;
  resetData: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const replaceSheet = ({ parsedData, sheets }: DataState, table: ParsedData) =>
  sheets.map((sheet) => (sheet.sheetName === parsedData?.sheetName ? table : sheet));

/** Changes the open table, also in the list of sheets. */
function changeTable(state: DataState, changes: Partial<ParsedData>): Partial<DataState> {
  if (!state.parsedData) return {};
  const changed = { ...state.parsedData, ...changes };
  return { parsedData: changed, sheets: replaceSheet(state, changed) };
}

/** Everything in the table and in the drawing that looks like personal data. */
function findPersonalData(data: ParsedData): PiiScanResult | null {
  if (data.isPersonalDataReviewed) return null;
  const scan = detectPii(data.headers, data.rows);
  const isReviewed = (columnName: string | undefined) => columnName !== undefined && Boolean(data.reviewedColumns?.includes(columnName));
  // A linked column shares the decision about its source.
  const isOpen = ({ columnName, linkedTo }: PiiMatch) => !isReviewed(columnName) && !(linkedTo !== undefined && isReviewed(data.headers[linkedTo]));
  const matches = [...scan.matches.filter(isOpen), ...scanDrawing(data.canvasData)];
  return matches.length > 0 ? { ...scan, hasPii: true, matches } : null;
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
    set({
      parsedData: data,
      sheets,
      piiScanResult: findPersonalData(data),
      isPiiStripped: false,
      error: null,
    });
  },
  replaceTable: (table) => get().loadData(table, replaceSheet(get(), table)),
  updateColumnType: (columnIndex, newType) => {
    const { parsedData } = get();
    if (parsedData && parsedData.columns[columnIndex]) {
      const newColumns = [...parsedData.columns];
      newColumns[columnIndex] = { ...newColumns[columnIndex], inferredType: newType, isTypeChosen: true };
      set((state) => changeTable(state, { columns: newColumns }));
    }
  },
  keepPersonalData: () => set((state) => ({ ...changeTable(state, { isPersonalDataReviewed: true }), piiScanResult: null })),
  applyPiiStripping: (selected) => {
    const { parsedData, piiScanResult } = get();
    if (!parsedData || !piiScanResult) return new Map();

    const matches = selected ?? piiScanResult.matches;
    const { headers, rows } = stripPii(
      parsedData.headers,
      parsedData.rows,
      matches.filter((match) => match.columnIndex !== DRAWING_TEXT)
    );
    const strippedColumns = new Set(matches.map((match) => match.columnIndex));
    // A message can show a value of a column, or a name of a column.
    const repeatsRemoved = (message: string) =>
      matches.some(({ columnName }) => message.startsWith(`Column "${columnName}"`)) || (strippedColumns.has(COLUMN_NAMES) && /column names/i.test(message));
    // A column profile holds example values, so profiles of stripped columns are made again.
    const newProfiles = inferColumnTypes(headers, rows);

    set((state) => ({
      ...changeTable(state, {
        headers,
        rows,
        columns: parsedData.columns.map((column, i) => (strippedColumns.has(i) ? newProfiles[i] : { ...column, name: headers[i] })),
        // The original drawing of a pedigree file repeats names and birth dates.
        // Without it, the pedigree is drawn again from the stripped table.
        canvasData: matches.length > 0 ? undefined : parsedData.canvasData,
        isPersonalDataReviewed: true,
        parseErrors: parsedData.parseErrors.filter(({ message }) => !repeatsRemoved(message)),
        // The original text and the original table still hold the values that were stripped.
        reading: undefined,
        original: undefined,
      }),
      isPiiStripped: matches.length === piiScanResult.matches.length,
      piiScanResult: null,
    }));
    const replaced = findReplacedValues([parsedData.headers, ...parsedData.rows], [headers, ...rows]);
    if (strippedColumns.has(DRAWING_TEXT)) {
      const remaining = new Set(rows.flat().map(String));
      textsOfDrawing(parsedData.canvasData).filter((text) => text && !remaining.has(text) && !replaced.has(text)).forEach((text) => replaced.set(text, null));
    }
    return replaced;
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

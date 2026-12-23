import { create } from 'zustand';
import { ParsedData, ColumnType } from '@/lib/parser/types';
import { PiiScanResult } from '@/lib/pii/types';
import { stripPii } from '@/lib/pii/stripper';

interface DataState {
  rawText: string | null;
  fileName: string | null;
  parsedData: ParsedData | null;
  piiScanResult: PiiScanResult | null;
  isPiiStripped: boolean;
  isLoading: boolean;
  error: string | null;
  setRawText: (text: string | null) => void;
  setFileName: (name: string | null) => void;
  setParsedData: (data: ParsedData) => void;
  updateColumnType: (columnIndex: number, newType: ColumnType) => void;
  setPiiScanResult: (result: PiiScanResult) => void;
  applyPiiStripping: () => void;
  resetData: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useDataStore = create<DataState>((set, get) => ({
  rawText: null,
  fileName: null,
  parsedData: null,
  piiScanResult: null,
  isPiiStripped: false,
  isLoading: false,
  error: null,
  setRawText: (text) => set({ rawText: text }),
  setFileName: (name) => set({ fileName: name }),
  setParsedData: (data) => set({ parsedData: data }),
  updateColumnType: (columnIndex, newType) => {
    const { parsedData } = get();
    if (parsedData && parsedData.columns[columnIndex]) {
      const newColumns = [...parsedData.columns];
      newColumns[columnIndex] = { ...newColumns[columnIndex], inferredType: newType };
      set({ parsedData: { ...parsedData, columns: newColumns } });
    }
  },
  setPiiScanResult: (result) => set({ piiScanResult: result }),
  applyPiiStripping: () => {
    const { parsedData, piiScanResult } = get();
    if (parsedData && piiScanResult) {
      const stripped = stripPii(parsedData.headers, parsedData.rows, piiScanResult.matches);
      set({
        parsedData: {
          ...parsedData,
          headers: stripped.headers,
          rows: stripped.rows,
        },
        isPiiStripped: true,
        piiScanResult: null,
      });
    }
  },
  resetData: () => set({
    rawText: null,
    fileName: null,
    parsedData: null,
    piiScanResult: null,
    isPiiStripped: false,
    error: null,
  }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error, isLoading: false }),
}));

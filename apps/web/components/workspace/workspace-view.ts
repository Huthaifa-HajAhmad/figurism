import type { EditorTab } from '@/components/editor/TabBar';

/** The two panels that share the right side. */
export type SideTool = 'fixes' | 'settings';
export type Tool = SideTool | 'table';

/** What is open around the figure. It is not part of the figure, so undo does not change it. */
export interface WorkspaceView {
  isTableOpen: boolean;
  side: SideTool | null;
  /** The panel that comes back when the table closes. */
  lastSide: SideTool;
  /** The settings that the user looked at last. */
  part: EditorTab;
  /** The settings of a part stand next to it, because the settings panel is closed. */
  isPartFloating: boolean;
  /** The table row that the user chose. */
  row: number | null;
  isFocused: boolean;
  /** What was open before the focus. */
  before: Pick<WorkspaceView, 'isTableOpen' | 'side'> | null;
}

export const FIRST_VIEW: WorkspaceView = {
  isTableOpen: false, side: 'settings', lastSide: 'settings', part: 'data', isPartFloating: false, row: null, isFocused: false, before: null,
};

/** From this width on, the outline or the table, the figure and a panel fit next to each other. */
const FITS_TABLE_AND_PANEL = 1360;
/** From this width on, the panel stays open when the table opens. */
const KEEPS_PANEL = 1600;

function toggleTable(view: WorkspaceView, screenWidth: number): WorkspaceView {
  if (view.isTableOpen) return { ...view, isTableOpen: false, row: null, side: view.isFocused ? view.side : view.lastSide };
  return { ...view, isTableOpen: true, side: screenWidth >= KEEPS_PANEL ? view.side : null };
}

/** Opens a tool, or closes it when it is open. */
export function toggleTool(view: WorkspaceView, tool: Tool, screenWidth: number): WorkspaceView {
  if (tool === 'table') return toggleTable(view, screenWidth);
  if (view.side === tool) return { ...view, side: null };
  const isTableOpen = view.isTableOpen && screenWidth >= FITS_TABLE_AND_PANEL;
  return { ...view, side: tool, lastSide: tool, isTableOpen, isPartFloating: view.isPartFloating && tool !== 'settings' };
}

/** Hides everything except the figure, or brings it back. */
export function toggleFocus(view: WorkspaceView): WorkspaceView {
  if (view.isFocused) return { ...view, ...view.before, before: null, isFocused: false, isPartFloating: false };
  const { isTableOpen, side } = view;
  return { ...view, isFocused: true, isTableOpen: false, side: null, isPartFloating: false, before: { isTableOpen, side } };
}

/** Shows a row in the table, which opens when it is closed. */
export function openRow(view: WorkspaceView, row: number, screenWidth: number): WorkspaceView {
  const withTable = view.isTableOpen ? view : toggleTable(view, screenWidth);
  return { ...withTable, row, isPartFloating: false };
}

/** Shows the settings of a part of the figure: in the panel, or next to the part when the panel is closed. */
export const openPart = (view: WorkspaceView, part: EditorTab): WorkspaceView => ({
  ...view, part, isPartFloating: view.side !== 'settings',
});

/** Closes the newest thing. Returns the same view when nothing is left to close. */
export function goBack(view: WorkspaceView, screenWidth: number): WorkspaceView {
  if (view.isPartFloating || view.row !== null) return { ...view, isPartFloating: false, row: null };
  if (view.isFocused) return toggleFocus(view);
  return view.isTableOpen ? toggleTable(view, screenWidth) : view;
}

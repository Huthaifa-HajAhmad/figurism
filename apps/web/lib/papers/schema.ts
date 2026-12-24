import { z } from 'zod';

/** A panel names its chart and holds no data, so a table exists only once and personal data is removed in one place. */
const panelSchema = z.object({
  id: z.string().min(1).max(100),
  slotIndex: z.number().int().min(0).max(9),
  /** What the caption says about this panel. */
  captionNote: z.string().max(5000).optional(),
  /** The saved chart of the user. */
  chartId: z.string().max(100).optional(),
  /** The chart type of an example, while the user has no own chart here. */
  exampleId: z.string().max(100).optional(),
});

const figureSchema = z.object({
  id: z.string().min(1).max(100),
  layoutGrid: z.enum(['1x1', '1x2', '2x1', '2x2', '1_top_2_bottom', '2_top_1_bottom', '2x3', '3x1', '1x3', '3x2', '1_track_2_bottom']),
  /** How many columns of the journal page the figure uses. */
  columns: z.enum(['one', 'two']),
  gap: z.number(),
  canvasHeight: z.number().positive(),
  splitRatioRow: z.number(),
  splitRatioCol: z.number(),
  panelLetterFormat: z.enum(['(A)', 'A', 'Fig. 1A', 'a', 'A.', 'Panel A', '[A]', '(a)']),
  panelLetterFontSize: z.number().positive(),
  panelLetterFontFamily: z.enum(['serif', 'sans']),
  /** One legend below the panels instead of one legend in each panel. */
  sharedLegend: z.boolean(),
  captionIntroduction: z.string().max(5000),
  panels: z.array(panelSchema).max(20),
});

export const paperSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().max(500),
  journal: z.enum(['nature_genetics', 'ajhg', 'gim']),
  /** The colours of every chart in the paper. Null: each chart keeps its own colours. */
  paletteId: z.string().max(100).nullable(),
  /** In their order in the paper: the first one is "Figure 1". */
  figures: z.array(figureSchema).min(1).max(50),
});

export type PanelRef = z.infer<typeof panelSchema>;
export type PaperFigure = z.infer<typeof figureSchema>;
export type PaperContent = z.infer<typeof paperSchema>;

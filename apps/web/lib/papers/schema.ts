import { z } from 'zod';

/** A paper holds texts and settings but no tables, so this is far more than one needs. */
export const MAX_PAPER_BYTES = 1024 * 1024;

/** A panel names its chart and holds no data, so a table exists only once and personal data is removed in one place. */
export const panelSchema = z.object({
  id: z.string().min(1).max(100),
  slotIndex: z.number().int().min(0).max(9),
  /** What the caption says about this panel. */
  captionNote: z.string().max(5000).optional(),
  /** The saved chart of the user. */
  chartId: z.string().max(100).optional(),
  /** The chart type of an example, while the user has no own chart here. */
  exampleId: z.string().max(100).optional(),
});

export const paperFigureSchema = z.object({
  id: z.string().min(1).max(100),
  layoutGrid: z.enum(['1x1', '1x2', '2x1', '2x2', '1_top_2_bottom', '2_top_1_bottom', '2x3', '3x1', '1x3', '3x2', '1_track_2_bottom']),
  /** How many columns of the journal page the figure uses. */
  columns: z.enum(['one', 'two']),
  gap: z.number().min(0).max(100),
  canvasHeight: z.number().min(50).max(3000),
  splitRatioRow: z.number().min(0).max(1),
  splitRatioCol: z.number().min(0).max(1),
  panelLetterFormat: z.enum(['(A)', 'A', 'Fig. 1A', 'a', 'A.', 'Panel A', '[A]', '(a)']),
  panelLetterFontSize: z.number().min(4).max(100),
  panelLetterFontFamily: z.enum(['serif', 'sans']),
  /** One legend below the panels instead of one legend in each panel. */
  sharedLegend: z.boolean(),
  captionIntroduction: z.string().max(5000),
  panels: z.array(panelSchema).max(20),
});

export const paperSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().max(500),
  journal: z.enum(['nature_genetics', 'ajhg', 'gim', 'ajmg', 'bmc', 'plos']),
  /** The colours of every chart in the paper. Null: each chart keeps its own colours. */
  paletteId: z.string().max(100).nullable(),
  /** In their order in the paper: the first one is "Figure 1". */
  figures: z.array(paperFigureSchema).min(1).max(50),
});

/** A paper as the browser sends it, with the time of its last change. */
export const sentPaperSchema = paperSchema.extend({ updatedAt: z.iso.datetime() });

export type PanelRef = z.infer<typeof panelSchema>;
export type PaperFigure = z.infer<typeof paperFigureSchema>;
export type PaperContent = z.infer<typeof paperSchema>;

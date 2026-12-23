import { z } from 'zod';

export const TemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  version: z.string(),
  category: z.enum(['universal', 'biomedical', 'genomics', 'tables', 'advanced']),
  tags: z.array(z.string()),
  description: z.string(),
  bestFor: z.string(),
  dataRequirements: z.object({
    minColumns: z.number(),
    requiredSlots: z.array(
      z.object({
        name: z.string(),
        label: z.string(),
        acceptedTypes: z.array(z.string()),
      })
    ),
    optionalSlots: z.array(
      z.object({
        name: z.string(),
        label: z.string(),
        acceptedTypes: z.array(z.string()),
      })
    ).optional(),
  }),
  detectionRules: z.object({
    columnNameHints: z.record(z.array(z.string())),
    dataShapeHints: z.object({
      minRows: z.number().optional(),
      maxRows: z.number().optional(),
    }).optional(),
    confidenceBoost: z.number().optional(),
  }).optional(),
  defaultStyles: z.object({
    colors: z.array(z.string()),
    axes: z.record(z.any()),
    thresholds: z.array(z.any()).optional(),
  }),
  journalPresets: z.record(
    z.object({
      fontFamily: z.string().optional(),
      fontSize: z.number().optional(),
      dimensions: z.object({
        width: z.number(),
        height: z.number(),
      }).optional(),
    })
  ).optional(),
  renderer: z.enum(['d3', 'plotly', 'table']),
  renderModule: z.string(),
});

export type TemplateConfig = z.infer<typeof TemplateSchema>;

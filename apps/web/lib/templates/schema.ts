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
    columnNameHints: z.record(z.string(), z.array(z.string())),
    dataShapeHints: z.object({
      minRows: z.number().optional(),
      maxRows: z.number().optional(),
    }).optional(),
    confidenceBoost: z.number().optional(),
  }).optional(),
});

export type TemplateConfig = z.infer<typeof TemplateSchema>;

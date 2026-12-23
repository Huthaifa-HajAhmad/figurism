export interface TemplateRecommendation {
  templateId: string;
  templateName: string;
  /** Why this figure fits the columns of the dataset. */
  rationale: string;
  /** Which column fills which role of the figure, for example { x: 'log2FoldChange', y: 'padj' }. */
  suggestedMappings: Record<string, string>;
}

export interface ColorPalette {
  id: string;
  name: string;
  category: 'categorical' | 'diverging' | 'sequential';
  colors: string[];
  description?: string;
}

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'okabe_ito',
    name: 'Okabe-Ito (Colorblind-Safe)',
    category: 'categorical',
    colors: ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7', '#000000'],
    description: 'Universal standard for accessible scientific publishing',
  },
  {
    id: 'scholarly',
    name: 'Scholarly Primary',
    category: 'categorical',
    colors: ['#0D7377', '#E07A5F', '#3D405B', '#81B29A', '#F2CC8F', '#2A9D8F', '#264653'],
    description: 'Figurism default editorial palette',
  },
  {
    id: 'nature_biomedical',
    name: 'Nature Biomedical',
    category: 'categorical',
    colors: ['#E64B35', '#4DBBD5', '#00A087', '#3C5488', '#F39B7F', '#8491B4', '#91D1C2', '#DC0000'],
    description: 'Nature Publishing Group standard biomedical colors',
  },
  {
    id: 'cell_press',
    name: 'Cell Press',
    category: 'categorical',
    colors: ['#2B5C8F', '#D95F02', '#7570B3', '#E7298A', '#66A61E', '#E6AB02', '#A6761D', '#666666'],
    description: 'High-contrast palette for Cell, Molecular Cell, and AJHG',
  },
  {
    id: 'nejm',
    name: 'NEJM Clinical',
    category: 'categorical',
    colors: ['#BC3C29', '#0072B5', '#E18727', '#20854E', '#7876B1', '#6F99AD', '#FFDC91', '#EE4C97'],
    description: 'New England Journal of Medicine standard palette',
  },
  {
    id: 'science_classic',
    name: 'Science Classic',
    category: 'categorical',
    colors: ['#3B4992', '#EE0000', '#008B45', '#631879', '#008280', '#BB0021', '#5F559B', '#A20056'],
    description: 'AAAS / Science publication palette',
  },
  {
    id: 'nature_genetics_semantic',
    name: 'Nature Genetics Semantic',
    category: 'categorical',
    colors: ['#0F4D92', '#8BCF8B', '#B64342', '#E9C46A', '#767676', '#42949E', '#9A4D8E', '#3775BA'],
    description: 'Semantic contrast hierarchy (Proband/Pathogenic blue, Benign green, Severe red, VUS amber, Control gray)',
  },
  {
    id: 'cell_genomics_contrast',
    name: 'Cell Genomics High-Contrast',
    category: 'categorical',
    colors: ['#1A365D', '#D69E2E', '#C53030', '#2B6CB0', '#38A169', '#805AD5', '#718096', '#DD6B20'],
    description: 'High-contrast palette for Cell Genomics & AJHG multi-track figures',
  },
  {
    id: 'teal_coral',
    name: 'Diverging Teal to Coral',
    category: 'diverging',
    colors: ['#0D7377', '#F7F7F7', '#E07A5F'],
    description: 'Low values teal, high values coral',
  },
  {
    id: 'blue_red',
    name: 'Diverging Blue to Red',
    category: 'diverging',
    colors: ['#2B5C8F', '#93B5D3', '#F7F7F7', '#E8A196', '#B23A2E'],
    description: 'Low values blue, high values red',
  },
  {
    id: 'purple_green',
    name: 'Diverging Purple to Green',
    category: 'diverging',
    colors: ['#6B3F87', '#BBA1CB', '#F7F7F7', '#A3CDA4', '#2E7A46'],
    description: 'Low values purple, high values green',
  },
  {
    id: 'diverging_coral_teal',
    name: 'Diverging Coral to Teal',
    category: 'diverging',
    colors: ['#E07A5F', '#F4A261', '#E9C46A', '#2A9D8F', '#0D7377'],
    description: 'Diverging scale for fold-change and log ratios',
  },
  {
    id: 'sequential_teal',
    name: 'Sequential Teal',
    category: 'sequential',
    colors: ['#E6F4F1', '#B3E0DB', '#80CBC4', '#4DB6AC', '#0D7377', '#08484A'],
    description: 'Sequential scale for density and heatmaps',
  },
  {
    id: 'viridis',
    name: 'Viridis',
    category: 'sequential',
    colors: ['#440154', '#414487', '#2A788E', '#22A884', '#7AD151', '#FDE725'],
    description: 'Perceptually uniform color scale',
  },
];

/** The light middle of a palette with two directions. */
const MIDDLE_COLOR = '#F7F7F7';

/** The palettes for charts with bars, lines or points. A group in a nearly white colour could not be seen. */
export const GROUP_PALETTES = COLOR_PALETTES.filter(({ colors }) => !colors.includes(MIDDLE_COLOR));

export function getPalette(id: string = 'okabe_ito'): ColorPalette {
  const norm = id.replace(/-/g, '_');
  return COLOR_PALETTES.find((p) => p.id === norm || p.id === id) || COLOR_PALETTES[0];
}

import { createContext } from 'react';

/** The text alternative of a chart: its kind and title, and the whole description that starts with them. */
export interface ChartText {
  name: string;
  description: string;
}

/** ChartRenderer writes the text alternative, and the element that is exported carries it. */
export const ChartDescription = createContext<ChartText | undefined>(undefined);

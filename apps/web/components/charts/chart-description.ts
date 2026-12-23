import { createContext } from 'react';

/** The text alternative of the chart. ChartRenderer writes it, and the element that is exported carries it. */
export const ChartDescription = createContext<string | undefined>(undefined);

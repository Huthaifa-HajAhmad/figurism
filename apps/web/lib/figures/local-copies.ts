import { createLocalCopies } from '@/lib/storage/local-copies';
import { upgradeRecord } from './table-content';
import type { ChartRecord } from './types';

export const figureCopies = createLocalCopies<ChartRecord>('figurism_saved_figures_v1', upgradeRecord);

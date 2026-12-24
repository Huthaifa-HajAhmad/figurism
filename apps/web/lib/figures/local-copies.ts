import { createLocalCopies } from '@/lib/storage/local-copies';
import type { SavedFigure } from './types';

export const figureCopies = createLocalCopies<SavedFigure>('figurism_saved_figures_v1');
export const { read: readLocalCopies, write: writeLocalCopy } = figureCopies;

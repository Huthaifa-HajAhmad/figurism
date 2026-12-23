import type { FigureEditor } from '../useFigureEditor';

/** What a group of style controls needs. */
export type StyleControlsProps = Pick<FigureEditor, 'chartType' | 'styles' | 'updateStyles'>;

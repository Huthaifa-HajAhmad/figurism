import type { MovableName } from '@/components/charts/movable-parts';
import type { FigureAnnotation } from '@/lib/figures/types';
import type { Figure } from './useFigureHistory';

/** A new place for a name. */
export interface NameMove {
  owner: MovableName['owner'];
  /** From the point to the middle of the name, on its base line. */
  offset: [x: number, y: number];
  /** The width of the name. */
  width: number;
}

/** A pin stores where its line ends. The text starts 5 pixels behind this end and stands 3.5 pixels lower. */
function movePin(offset: [number, number], width: number) {
  const [x, y] = offset;
  const reach = width / 2 + 5;
  return { dx: x >= 0 ? Math.max(0, x - reach) : Math.min(-1, x + reach), dy: y - 3.5 };
}

/** The changes of a figure when names get new places. */
export function moveNames({ styles, annotations }: Figure, moves: NameMove[]): Partial<Figure> {
  const ofChart = moves.flatMap(({ owner, offset }) => ('name' in owner ? [[owner.name, offset] as const] : []));
  const ofPins = new Map(moves.flatMap(({ owner, offset, width }) => ('pin' in owner ? [[owner.pin, movePin(offset, width)] as const] : [])));
  return {
    ...(ofChart.length > 0 && { styles: { ...styles, nameOffsets: { ...styles.nameOffsets, ...Object.fromEntries(ofChart) } } }),
    ...(ofPins.size > 0 && { annotations: annotations.map((item): FigureAnnotation => ({ ...item, ...ofPins.get(item.id) }) as FigureAnnotation) }),
  };
}

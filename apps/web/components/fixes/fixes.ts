import type { Check } from './checks';

/** A check that is not passed. The number stands in the list and in the figure. */
export type Fix = Check & { number: number };

export interface Fixes {
  open: Fix[];
  done: Check[];
  /** False while the figure is not measured yet. */
  isReady: boolean;
}

/** Null means that the figure is not measured yet. */
export const sortChecks = (checks: Check[] | null): Fixes => ({
  open: (checks ?? []).filter(({ isOk }) => !isOk).map((check, index) => ({ ...check, number: index + 1 })),
  done: (checks ?? []).filter(({ isOk }) => isOk),
  isReady: checks !== null,
});

/** Every step holds a whole figure. Unchanged parts are shared between the steps, so a step needs little memory. */
export interface History<T> {
  past: T[];
  present: T;
  future: T[];
  /** The last change, to recognise a slider that is still moving. */
  last?: ChangeInfo;
}

interface ChangeInfo {
  time: number;
  /** Fast changes with the same group become one step. A change without a group is always a step of its own. */
  group?: string;
  /** The name of one pull with the mouse. All its changes are one step, also when the user stops for a while. */
  movement?: string;
}

const MAX_STEPS = 100;
/** The longest pause, in milliseconds, between two changes that belong to one movement. */
const GROUP_PAUSE = 800;

export const startHistory = <T>(present: T): History<T> => ({ past: [], present, future: [] });

export function record<T extends object>(history: History<T>, changes: Partial<T>, info: ChangeInfo): History<T> {
  const { past, present, last } = history;
  const isChanged = (Object.keys(changes) as (keyof T)[]).some((key) => !Object.is(changes[key], present[key]));
  if (!isChanged) return history;

  const isSameSetting = info.group !== undefined && info.group === last?.group;
  const isSameMovement = isSameSetting && (info.movement === last?.movement && (info.movement !== undefined || info.time - last!.time <= GROUP_PAUSE));
  return {
    past: isSameMovement ? past : [...past, present].slice(-MAX_STEPS),
    present: { ...present, ...changes },
    future: [],
    last: info,
  };
}

/** Changes the figure in every step. Undo and redo then cannot bring back what was removed. */
export function changeAllSteps<T>(history: History<T>, edit: (step: T) => T): History<T> {
  return { ...history, past: history.past.map(edit), present: edit(history.present), future: history.future.map(edit) };
}

export function undo<T>(history: History<T>): History<T> {
  const { past, present, future } = history;
  if (past.length === 0) return history;
  return { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] };
}

export function redo<T>(history: History<T>): History<T> {
  const { past, present, future } = history;
  if (future.length === 0) return history;
  return { past: [...past, present], present: future[0], future: future.slice(1) };
}

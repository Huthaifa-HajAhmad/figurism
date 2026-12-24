import type { FixView } from './useFixView';

/** What the export window says while something is to fix. It does not stop the export. */
export function fixNotice({ list, showList }: Pick<FixView, 'list' | 'showList'>) {
  const count = list.open.length;
  if (count === 0) return undefined;
  return { text: `${count} ${count === 1 ? 'thing' : 'things'} to fix. You can still export.`, action: 'Show the list', onPress: showList };
}

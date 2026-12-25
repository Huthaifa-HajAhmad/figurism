import React from 'react';
import { Notice } from '@/components/ui/Notice';
import type { TableOneState } from './useTableOne';

const MOST_NAMES = 5;

function listNames(names: string[]): string {
  const shown = names.slice(0, MOST_NAMES).join(', ');
  return names.length > MOST_NAMES ? `${shown} and ${names.length - MOST_NAMES} more` : shown;
}

/** Table 1 needs one row for each participant. Only the user can say which row to keep. */
function RepeatsWarning({ repeats }: Pick<TableOneState, 'repeats'>) {
  if (!repeats) return null;
  return (
    <Notice tone="warning">
      <p className="font-semibold">Some participants may be counted more than once</p>
      <p className="mt-1">
        &quot;{repeats.column}&quot; has {repeats.entries} different entries in {repeats.rows} rows, and this table counts every row as one participant.
        Use a file with one row for each participant, for example only the first visit.
      </p>
    </Notice>
  );
}

/** Names what can make a person recognisable. It hides nothing: the user knows the rules of the study. */
function SmallCountsWarning({ small: { groups, counts, ranges } }: Pick<TableOneState, 'small'>) {
  if (groups.length + counts.length + ranges.length === 0) return null;
  return (
    <Notice tone="warning" role="status">
      <p className="font-semibold">Small numbers can make a person recognisable</p>
      <ul className="ml-5 mt-1 list-disc">
        {groups.length > 0 && <li>Groups with fewer than 5 participants: {listNames(groups)}.</li>}
        {counts.length > 0 && <li>Rows about fewer than 5 participants: {listNames(counts)}.</li>}
        {ranges.length > 0 && <li>The lowest and the highest value can each belong to one person: {listNames(ranges)}. Quartiles show less about single persons.</li>}
      </ul>
      <p className="mt-1">Nothing is hidden. Check the rules of your ethics committee and journal before you publish. You can also combine entries in your data or leave rows out.</p>
    </Notice>
  );
}

export function TableWarnings({ repeats, small }: Pick<TableOneState, 'repeats' | 'small'>) {
  return (
    <>
      <RepeatsWarning repeats={repeats} />
      <SmallCountsWarning small={small} />
    </>
  );
}

import React, { useEffect, useRef } from 'react';
import { Check as CheckIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Check } from './checks';
import { FixNumber } from './FixNumber';
import type { Fix, Fixes } from './fixes';

interface FixListProps {
  fixes: Fixes;
  /** The item whose number the user pressed in the figure. */
  chosen: { id: string } | null;
  /** The user points at an item, or at none. */
  onPoint: (id: string | null) => void;
  /** Settings that would show the data better. They stand after everything that has to be fixed. */
  suggestions?: React.ReactNode;
}

function OpenItem({ fix, onPoint }: { fix: Fix } & Pick<FixListProps, 'onPoint'>) {
  return (
    <li
      data-fix={fix.id}
      tabIndex={-1}
      onMouseEnter={() => onPoint(fix.id)}
      onMouseLeave={() => onPoint(null)}
      onFocus={() => onPoint(fix.id)}
      onBlur={() => onPoint(null)}
      className="grid grid-cols-[26px_1fr] gap-2.5 rounded-[11px] bg-warning-light px-3 pb-3 pt-[13px] text-warning"
    >
      <FixNumber number={fix.number} />
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold text-text-primary">{fix.name}</h3>
        <p className="mb-2.5 mt-0.5 break-words text-sm">{fix.text}</p>
        <div className="flex flex-wrap gap-1">
          {fix.actions?.map(({ label, run }) => <Button key={label} size="md" className="!px-3" onClick={run}>{label}</Button>)}
        </div>
      </div>
    </li>
  );
}

/** A passed check. Its action is only useful where it shows something, such as the rows that are left out. */
function DoneItem({ check }: { check: Check }) {
  return (
    <li className="grid grid-cols-[18px_1fr] gap-2.5 py-2 text-sm">
      <CheckIcon className="mt-0.5 h-4 w-4 text-success" />
      <div>
        <b className="font-semibold">{check.name}</b>
        <p className="text-text-secondary">{check.text}</p>
        {check.id === 'rows' && check.actions?.map(({ label, run }) => (
          <button key={label} type="button" onClick={run} className="font-semibold text-accent underline-offset-2 hover:underline">{label}</button>
        ))}
      </div>
    </li>
  );
}

/** What to repair before the figure goes to a journal, and what is already good. */
export function FixList({ fixes: { open, done, isReady }, chosen, onPoint, suggestions }: FixListProps) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (chosen) ref.current?.querySelector<HTMLElement>(`[data-fix="${chosen.id}"]`)?.focus();
  }, [chosen]);

  if (!isReady) return <p className="text-sm text-text-secondary">The figure is being checked.</p>;
  const hasPlace = open.some(({ spot }) => spot);
  return (
    <>
      <h2 className="text-h2 font-semibold">{open.length === 0 ? 'Nothing to fix' : `${open.length} ${open.length === 1 ? 'thing' : 'things'} to fix`}</h2>
      <p className="mt-1 text-sm text-text-secondary">
        {open.length === 0 ? 'This figure passes every check below.' : hasPlace && 'A number also stands at its place in the figure.'}
      </p>
      <ol ref={ref} className="-mx-1.5 mt-4 grid gap-2">
        {open.map((fix) => <OpenItem key={fix.id} fix={fix} onPoint={onPoint} />)}
      </ol>
      {/* A chart that is not complete needs its columns first. */}
      {!open.some(({ id }) => id === 'columns') && suggestions}
      <h3 className="mb-1 mt-6 text-[15px] font-semibold">Checked</h3>
      <ul>{done.map((check) => <DoneItem key={check.id} check={check} />)}</ul>
    </>
  );
}

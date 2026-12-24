import React, { useId } from 'react';
import { CustomSelect, type SelectOption } from '@/components/ui/CustomSelect';
import { LABEL_CLASS } from '@/components/ui/field';

interface OutlinePanelProps {
  label: string;
  /** The name of the paper, above the journal. */
  title?: React.ReactNode;
  journal: string;
  journals: SelectOption[];
  onJournalChange: (journal: string) => void;
  children: React.ReactNode;
}

/** The panel at the left side: the journal, and a list of what belongs together. */
export function OutlinePanel({ label, title, journal, journals, onJournalChange, children }: OutlinePanelProps) {
  const id = useId();
  return (
    <nav
      aria-label={label}
      style={{ viewTransitionName: 'outline' }}
      className="w-[246px] flex-none overflow-y-auto border-r border-border bg-canvas px-3 py-5 max-laptop:w-[210px] max-tablet:hidden"
    >
      {title}
      <div className="px-2 pb-5">
        <label htmlFor={id} className={LABEL_CLASS}>Journal</label>
        <CustomSelect id={id} value={journal} onChange={onJournalChange} options={journals} />
      </div>
      {children}
    </nav>
  );
}

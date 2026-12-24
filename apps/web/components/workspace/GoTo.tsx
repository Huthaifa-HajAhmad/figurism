import React, { useId, useState } from 'react';
import { Search } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { findDestinations, type Destination } from './goto-search';

interface GoToProps {
  destinations: Destination[];
  onClose: () => void;
  areKeysOn: boolean;
  onKeysChange: (isOn: boolean) => void;
}

interface ResultsProps {
  /** The search field refers to the list and to the chosen result by their ids. */
  id: string;
  results: Destination[];
  position: number;
  onChoose: (destination: Destination) => void;
}

function Results({ id, results, position, onChoose }: ResultsProps) {
  return (
    <>
      <ul id={`${id}-list`} role="listbox" aria-label="Results" className="p-[7px]">
        {results.map((destination, index) => (
          <li
            key={`${destination.detail} ${destination.name} ${index}`}
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === position}
            onClick={() => onChoose(destination)}
            className="flex cursor-pointer items-center justify-between gap-4 rounded-[9px] px-3 py-2.5 hover:bg-surface aria-selected:bg-accent-light"
          >
            <span className="truncate">{destination.name}</span>
            <small className="flex-none text-sm text-text-secondary">{destination.detail}</small>
          </li>
        ))}
      </ul>
      <p role="status" className={results.length ? 'sr-only' : 'px-[19px] pb-5 text-sm text-text-secondary'}>
        {results.length ? `${results.length} results` : 'Nothing has this name.'}
      </p>
    </>
  );
}

/** Finds a tool, a part of the figure, a row or another figure by its name. */
export function GoTo({ destinations, onClose, areKeysOn, onKeysChange }: GoToProps) {
  const id = useId();
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState(0);
  const results = findDestinations(destinations, search);

  const choose = (destination: Destination | undefined) => {
    if (!destination) return;
    onClose();
    destination.go();
  };

  const handleKey = (event: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
    if (event.key === 'Enter') choose(results[position]);
    if (!steps[event.key] || results.length === 0) return;
    event.preventDefault();
    setPosition((position + steps[event.key] + results.length) % results.length);
  };

  return (
    <Dialog label="Go to" onClose={onClose} className="!mt-[13vh] max-w-[560px]">
      <div className="flex items-center gap-3 border-b border-border px-[18px] text-text-secondary">
        <Search className="h-[18px] w-[18px] flex-none" />
        <input
          type="text"
          role="combobox"
          aria-label="Go to a tool, a row or a figure"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={results.length > 0 ? `${id}-${position}` : undefined}
          placeholder="Go to a tool, a row or a figure"
          value={search}
          onChange={(event) => { setSearch(event.target.value); setPosition(0); }}
          onKeyDown={handleKey}
          className="h-[58px] w-full bg-transparent text-lg text-text-primary outline-none placeholder:text-text-secondary"
        />
      </div>
      <Results id={id} results={results} position={position} onChoose={choose} />
      <label className="flex cursor-pointer items-center gap-2 border-t border-border px-[18px] py-3 text-sm text-text-secondary">
        <input type="checkbox" checked={areKeysOn} onChange={(event) => onKeysChange(event.target.checked)} />
        Single keys such as T and F open the tools
      </label>
    </Dialog>
  );
}

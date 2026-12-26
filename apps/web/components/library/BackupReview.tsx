import React from 'react';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { Notice } from '@/components/ui/Notice';
import type { Compared, ComparedWork, Versions } from '@/lib/backup/compare-work';
import type { ChartRecord } from '@/lib/figures/types';
import type { Paper } from '@/lib/papers/paper';
import { countOf } from './count-of';
import type { ReviewedBackup } from './useOpenBackup';

type Item = Compared<Paper | ChartRecord>;

const all = ({ papers, charts }: ComparedWork): Item[] => [...papers, ...charts];
const nameOf = ({ title }: Item) => title.trim() || 'Untitled';

/** False when the file has nothing that this browser does not have. */
export const hasWorkToAdd = (compared: ComparedWork) =>
  compared.lostTables.length > 0 || all(compared).some(({ status }) => status === 'new' || status === 'different');

function countStatus({ papers, charts }: ComparedWork, status: Item['status']): string {
  const [paperCount, chartCount] = [papers, charts].map((items) => items.filter((item) => item.status === status));
  return [paperCount.length && countOf(paperCount, 'paper'), chartCount.length && countOf(chartCount, 'chart')].filter(Boolean).join(' and ');
}

function describeVersion({ saved, draft }: Versions<Paper | ChartRecord>): string {
  const time = new Date((draft ?? saved)!.updatedAt).toLocaleString();
  return draft ? `${time}, with unsaved changes` : time;
}

const VERSIONS = [{ value: 'here', label: 'This browser' }, { value: 'file', label: 'The file' }] as const;

function DifferentItem({ item, isFromFile, onChoose }: { item: Item; isFromFile: boolean; onChoose: (isFromFile: boolean) => void }) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{nameOf(item)}</p>
        <p className="text-xs text-text-secondary">This browser: {describeVersion(item.here)}</p>
        <p className="text-xs text-text-secondary">The file: {describeVersion(item.file)}</p>
      </div>
      <ChoiceGroup label={`Version of ${nameOf(item)}`} options={VERSIONS} value={isFromFile ? 'file' : 'here'} onChange={(value) => onChoose(value === 'file')} />
    </li>
  );
}

interface BackupReviewProps {
  reviewed: ReviewedBackup;
  fromFile: ReadonlySet<string>;
  onChoose: (id: string, isFromFile: boolean) => void;
}

/** What is in a backup file, compared with this browser. */
export function BackupReview({ reviewed: { backup, compared }, fromFile, onChoose }: BackupReviewProps) {
  const [added, same] = [countStatus(compared, 'new'), countStatus(compared, 'same')];
  const different = all(compared).filter(({ status }) => status === 'different');
  const foreign = all(compared).filter(({ status }) => status === 'foreign');
  const isAllHere = same && foreign.length + backup.unreadable.length === 0;
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="font-medium">Backup of {new Date(backup.createdAt).toLocaleString()}</p>
        {added && <p>New in this browser: {added}.</p>}
        {same && (hasWorkToAdd(compared) || !isAllHere) && <p>Already here: {same}.</p>}
        {!hasWorkToAdd(compared) && <p>{isAllHere ? 'Everything in this file is already in this browser.' : 'Nothing in this file can be added.'}</p>}
        {compared.lostTables.length > 0 && <p>Tables that are missing or damaged here, and come back: {compared.lostTables.length}.</p>}
      </div>
      {different.length > 0 && (
        <section aria-labelledby="different-work">
          <h3 id="different-work" className="font-semibold">Different here and in the file</h3>
          <p className="text-text-secondary">Choose which version you want to keep. The other one is replaced, together with its unsaved changes.</p>
          <ul className="mt-2 max-h-60 divide-y divide-border overflow-y-auto">
            {different.map((item) => (
              <DifferentItem key={item.id} item={item} isFromFile={fromFile.has(item.id)} onChoose={(isFromFile) => onChoose(item.id, isFromFile)} />
            ))}
          </ul>
        </section>
      )}
      {foreign.length > 0 && <Notice tone="warning">These belong to another account in this browser and are left out: {foreign.map(nameOf).join(', ')}.</Notice>}
      {backup.unreadable.length > 0 && <Notice tone="warning">These parts of the file cannot be read and are left out: {backup.unreadable.join(', ')}.</Notice>}
    </div>
  );
}

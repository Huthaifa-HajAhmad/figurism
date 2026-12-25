import React, { useState } from 'react';
import { Copy, Search, Trash2 } from 'lucide-react';
import { readChart } from '@/components/composer/composition';
import { PanelChart } from '@/components/composer/PanelChart';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { FIELD_CLASS } from '@/components/ui/field';
import { useChartTables } from '@/components/papers/useChartTables';
import { IconButton } from '@/components/ui/IconButton';
import { resolveChartDimensions } from '@/lib/charts/resolve-dimensions';
import type { ChartRecord } from '@/lib/figures/types';
import { chartAddress, paperName, type Paper } from '@/lib/papers/paper';
import { TemplateRegistry } from '@/lib/templates/registry';
import { LibraryRow, STRIP_CLASS } from './PaperRow';
import { Thumbnail } from './Thumbnail';

const NEW_PAPER = 'new';
const kindOf = ({ templateId }: ChartRecord) => TemplateRegistry.getById(templateId)?.name ?? templateId;

export interface ChartActions {
  /** Without a paper, the user first makes a new one. */
  onPutInto: (chart: ChartRecord, paper: Paper | undefined) => void;
  onDuplicate: (chart: ChartRecord) => void;
  onDelete: (chart: ChartRecord) => void;
}

/** It is only there when the chart comes near, so the tables of the others are not loaded. */
function ChartPicture({ chart }: { chart: ChartRecord }) {
  const { charts: [loaded] } = useChartTables([chart]);
  return loaded && <PanelChart panel={readChart(loaded)} paletteId={null} journalPreset={chart.journalPreset} {...resolveChartDimensions(chart.journalPreset)} />;
}

function ChartItem({ chart, papers, actions }: { chart: ChartRecord; papers: Paper[]; actions: ChartActions }) {
  const size = resolveChartDimensions(chart.journalPreset);
  const name = chart.title || 'Untitled chart';
  return (
    <li>
      <Thumbnail size={size} address={chartAddress(chart.id)} label={`Open ${name}`}>
        <ChartPicture chart={chart} />
      </Thumbnail>
      <h3 className="mt-1 max-w-64 truncate font-semibold">{name}</h3>
      <p className="mb-2 text-xs text-text-secondary">{kindOf(chart)}</p>
      <div className="flex w-52 items-center">
        <CustomSelect
          size="sm"
          label={`Put ${name} into a paper`}
          placeholder="Put into a paper"
          value=""
          onChange={(value) => actions.onPutInto(chart, papers.find(({ id }) => id === value))}
          options={[...papers.map((paper) => ({ value: paper.id, label: paperName(paper) })), { value: NEW_PAPER, label: 'New paper…' }]}
        />
        <IconButton label={`Duplicate ${name}`} tooltip="Duplicate" onClick={() => actions.onDuplicate(chart)} className="ml-1.5"><Copy className="h-4 w-4" /></IconButton>
        <IconButton label={`Delete ${name}`} tooltip="Delete" isDanger onClick={() => actions.onDelete(chart)}><Trash2 className="h-4 w-4" /></IconButton>
      </div>
    </li>
  );
}

/** The charts that are in no paper yet. */
export function UnsortedRow({ charts, papers, actions }: { charts: ChartRecord[]; papers: Paper[]; actions: ChartActions }) {
  const [search, setSearch] = useState('');
  const found = charts.filter((chart) => `${chart.title} ${kindOf(chart)}`.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <LibraryRow
      label="Unsorted"
      about={
        <>
          <h2 className="mb-2 text-[21px] font-semibold leading-[1.22]">Unsorted</h2>
          <p className="mb-3.5 text-text-secondary">{charts.length} {charts.length === 1 ? 'chart is' : 'charts are'} in no paper yet.</p>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
            <input type="search" aria-label="Search the unsorted charts" placeholder="Search" value={search} onChange={(event) => setSearch(event.target.value)} className={`${FIELD_CLASS} h-9 pl-8 pr-2`} />
          </div>
        </>
      }
    >
      {found.length === 0
        ? <p className="text-text-secondary">No chart has this name.</p>
        : <ul className={STRIP_CLASS}>{found.map((chart) => <ChartItem key={chart.id} chart={chart} papers={papers} actions={actions} />)}</ul>}
    </LibraryRow>
  );
}

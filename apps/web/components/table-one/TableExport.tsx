import React, { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { DOCX_TYPE, encodeDocx } from '@/lib/export/docx';
import { downloadBlob } from '@/lib/export/save-figure';
import { toHtmlTable, toTabText } from '@/lib/export/table-text';
import type { TableOne } from '@/lib/table-one/types';

/** Spreadsheets need this sign at the start, or they read "–" and "—" wrongly. */
const UTF8_SIGN = '\uFEFF';

/** Word pastes the HTML as a table, and simple text fields take the text. Some browsers refuse HTML and copy only text. */
async function copyTable(title: string, table: TableOne): Promise<void> {
  const text = toTabText(title, table);
  const asBlob = (content: string, type: string) => new Blob([content], { type });
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': asBlob(toHtmlTable(title, table), 'text/html'), 'text/plain': asBlob(text, 'text/plain') })]);
  } catch {
    await navigator.clipboard.writeText(text);
  }
}

export function TableExport({ title, table }: { title: string; table: TableOne }) {
  /** The table that was copied. After a change, the message goes away. */
  const [copied, setCopied] = useState<{ table: TableOne; title: string; isDone: boolean } | null>(null);
  const isEmpty = table.rows.length === 0;
  const copy = () => copyTable(title, table).then(() => true, () => false).then((isDone) => setCopied({ table, title, isDone }));
  const message = copied?.table === table && copied.title === title ? copied : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="primary" size="md" disabled={isEmpty} onClick={() => downloadBlob(new Blob([encodeDocx(title, table)], { type: DOCX_TYPE }), 'table-1.docx')}>
        <Download className="h-4 w-4" />Word file
      </Button>
      <Button size="md" disabled={isEmpty} onClick={() => downloadBlob(new Blob([UTF8_SIGN, toTabText(title, table)], { type: 'text/tab-separated-values;charset=utf-8' }), 'table-1.tsv')}>
        <Download className="h-4 w-4" />Text file
      </Button>
      <Button size="md" disabled={isEmpty} onClick={copy}><Copy className="h-4 w-4" />Copy</Button>
      <span aria-live="polite" className="text-sm text-text-secondary">
        {message && (message.isDone ? 'Copied' : 'The table could not be copied. Please allow this page to use the clipboard and try again.')}
      </span>
    </div>
  );
}

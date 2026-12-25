import type { PrintedTable } from '../table-one/types';
import { escapeXml } from './ooxml';

const headerOf = ({ columns }: PrintedTable) => ['Characteristic', ...columns.map(({ name, count }) => `${name} (N = ${count})`)];

/** A tab or a new line inside a name would start a new cell. */
const oneLine = (text: string) => text.replace(/[\t\r\n]+/g, ' ');

/** The table as text with tabs between the cells. Spreadsheets and text programs can read it. */
export function toTabText(title: string, table: PrintedTable): string {
  const rows = table.rows.map(({ label, isDetail, cells }) => [`${isDetail ? '  ' : ''}${label}`, ...table.columns.map((_, i) => cells[i]?.text ?? '')]);
  const lines = [headerOf(table), ...rows].map((cells) => cells.map(oneLine).join('\t'));
  return [oneLine(title), '', ...lines, ...(table.notes.length > 0 ? ['', ...table.notes.map(oneLine)] : [])].join('\n');
}

const LINE = '1px solid black';

/** The table as HTML, which Word and other text programs read from the clipboard. They need the look in each cell. */
export function toHtmlTable(title: string, table: PrintedTable): string {
  const header = headerOf(table).map((text, i) => `<th scope="col" style="border-top:${LINE};border-bottom:${LINE};padding:4px 8px;text-align:${i ? 'center' : 'left'}">${escapeXml(text)}</th>`);
  const rows = table.rows.map(({ label, isDetail, cells }, place) => {
    const border = place === table.rows.length - 1 ? `border-bottom:${LINE};` : '';
    const values = table.columns.map((_, i) => `<td style="${border}padding:4px 8px;text-align:center">${escapeXml(cells[i]?.text ?? '')}</td>`);
    return `<tr><th scope="row" style="${border}padding:4px 8px 4px ${isDetail ? 24 : 8}px;text-align:left;font-weight:normal">${escapeXml(label)}</th>${values.join('')}</tr>`;
  });
  return `<p><b>${escapeXml(title)}</b></p><table style="border-collapse:collapse"><thead><tr>${header.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
    + table.notes.map((note) => `<p><small>${escapeXml(note)}</small></p>`).join('');
}

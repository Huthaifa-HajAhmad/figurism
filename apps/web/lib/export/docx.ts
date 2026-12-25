import type { PrintedTable } from '../table-one/types';
import { escapeXml, HEAD, PACKAGE, relations, TYPE, zipParts } from './ooxml';

export const DOCX_TYPE = `${TYPE}.wordprocessingml.document`;
const NAMESPACE = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

/** Word counts lengths in twips: 1,440 for each inch. The page is A4 with a margin of one inch. */
const PAGE = { short: 11906, long: 16838, margin: 1440 };
/** More groups than this need the long side of the page. */
const MOST_IN_PORTRAIT = 5;
const INDENT = 280;
const NAME_SHARE = 0.34;

const CONTENT_TYPES = `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`
  + `<Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${TYPE}.wordprocessingml.document.main+xml"/>`
  + `<Override PartName="/word/styles.xml" ContentType="${TYPE}.wordprocessingml.styles+xml"/></Types>`;

/** Sizes are in half points, so 20 is 10 points. */
const STYLES = `${HEAD}<w:styles ${NAMESPACE}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>`
  + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>'
  + '<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:after="120"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>'
  + '<w:style w:type="paragraph" w:customStyle="1" w:styleId="TableNote"><w:name w:val="Table Note"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="60"/></w:pPr><w:rPr><w:sz w:val="16"/><w:szCs w:val="16"/></w:rPr></w:style></w:styles>';

const LINE = 'w:val="single" w:sz="8" w:space="0" w:color="auto"';

interface CellLook {
  width: number;
  isHeader?: boolean;
  isCentered?: boolean;
  isDetail?: boolean;
}

/** One cell. Each line is a text of its own, for example the name of a group and its size. */
function cellXml(lines: string[], { width, isHeader, isCentered, isDetail }: CellLook): string {
  const look = `<w:pPr><w:spacing w:before="40" w:after="40"/>${isDetail ? `<w:ind w:left="${INDENT}"/>` : ''}${isCentered ? '<w:jc w:val="center"/>' : ''}</w:pPr>`;
  const texts = lines.map((line) => `<w:t xml:space="preserve">${escapeXml(line)}</w:t>`).join('<w:br/>');
  const border = isHeader ? `<w:tcBorders><w:bottom ${LINE}/></w:tcBorders><w:vAlign w:val="bottom"/>` : '';
  return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${border}</w:tcPr><w:p>${look}<w:r>${isHeader ? '<w:rPr><w:b/></w:rPr>' : ''}${texts}</w:r></w:p></w:tc>`;
}

/** A row stays on one page, and the header comes again on each page. */
const rowXml = (cells: string, isHeader = false) => `<w:tr><w:trPr><w:cantSplit/>${isHeader ? '<w:tblHeader/>' : ''}</w:trPr>${cells}</w:tr>`;

function tableXml(title: string, { columns, rows }: PrintedTable, pageWidth: number): string {
  const width = Math.floor((pageWidth * (1 - NAME_SHARE)) / columns.length);
  const nameWidth = pageWidth - width * columns.length;
  const header = cellXml(['Characteristic'], { width: nameWidth, isHeader: true })
    + columns.map(({ name, count }) => cellXml([name, `(N = ${count})`], { width, isHeader: true, isCentered: true })).join('');
  const body = rows.map(({ label, isDetail, cells }) => rowXml(
    cellXml([label], { width: nameWidth, isDetail }) + columns.map((_, i) => cellXml([cells[i]?.text ?? ''], { width, isCentered: true })).join('')));
  return `<w:tbl><w:tblPr><w:tblW w:w="${pageWidth}" w:type="dxa"/><w:tblBorders><w:top ${LINE}/><w:bottom ${LINE}/></w:tblBorders><w:tblLayout w:type="fixed"/>`
    + `<w:tblLook w:val="0020" w:firstRow="1"/><w:tblCaption w:val="${escapeXml(title)}"/></w:tblPr>`
    + `<w:tblGrid><w:gridCol w:w="${nameWidth}"/>${`<w:gridCol w:w="${width}"/>`.repeat(columns.length)}</w:tblGrid>${rowXml(header, true)}${body.join('')}</w:tbl>`;
}

const paragraph = (style: string, text: string) => `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;

/** Writes a Word file with one table, its title and its notes. */
export function encodeDocx(title: string, table: PrintedTable): Uint8Array<ArrayBuffer> {
  const isWide = table.columns.length > MOST_IN_PORTRAIT;
  const [width, height] = isWide ? [PAGE.long, PAGE.short] : [PAGE.short, PAGE.long];
  const page = `<w:sectPr><w:pgSz w:w="${width}" w:h="${height}"${isWide ? ' w:orient="landscape"' : ''}/>`
    + `<w:pgMar w:top="${PAGE.margin}" w:right="${PAGE.margin}" w:bottom="${PAGE.margin}" w:left="${PAGE.margin}" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>`;
  // Word wants a paragraph after a table, also when there are no notes.
  const notes = (table.notes.length > 0 ? table.notes : ['']).map((note) => paragraph('TableNote', note)).join('');
  return zipParts({
    '[Content_Types].xml': CONTENT_TYPES,
    '_rels/.rels': relations([['officeDocument', 'word/document.xml']]),
    'word/document.xml': `${HEAD}<w:document ${NAMESPACE}><w:body>${paragraph('Caption', title)}${tableXml(title, table, width - 2 * PAGE.margin)}${notes}${page}</w:body></w:document>`,
    'word/_rels/document.xml.rels': relations([['styles', 'styles.xml']]),
    'word/styles.xml': STYLES,
  });
}

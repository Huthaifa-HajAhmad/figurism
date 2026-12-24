import { strFromU8 } from 'fflate';

/**
 * The text of one XML file inside an Excel file. Some programs write "<x:row>" instead of "<row>".
 * Both mean the same, so the part in front of the name is removed.
 */
export function readXml(content: Uint8Array): string {
  const xml = strFromU8(content);
  return /<\w+:(worksheet|workbook|Relationships)\b/.test(xml) ? xml.replace(/<(\/?)\w+:/g, '<$1') : xml;
}

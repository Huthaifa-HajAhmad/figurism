/** True when a font file contains one of the letters. A range looks like "U+0-FF, U+131" or "U+00??". */
function coversText(unicodeRange: string, text: string): boolean {
  if (!unicodeRange) return true;
  const codes = [...text].map((letter) => letter.codePointAt(0)!);
  return unicodeRange.split(',').some((part) => {
    const [first, last = first] = part.trim().slice(2).split('-');
    const from = parseInt(first.replace(/\?/g, '0'), 16);
    const to = parseInt(last.replace(/\?/g, 'F'), 16);
    return codes.some((code) => code >= from && code <= to);
  });
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Replaces the address of the font file by the file itself. */
async function includeFile(rule: string, base: string): Promise<string> {
  const [address, path] = rule.match(/url\(["']?([^"')]+)["']?\)/)!;
  const response = await fetch(new URL(path, base));
  return rule.replace(address, `url("${await toDataUrl(await response.blob())}")`);
}

/**
 * The web fonts that a figure uses, as CSS that contains the font files.
 * A picture or a print page is separate from the web page and cannot use its fonts. Without them the text
 * changes to Arial and Times, and gets another width than on the screen.
 */
export async function readFigureFonts(svg: SVGSVGElement): Promise<string> {
  const markup = svg.outerHTML;
  const text = svg.textContent ?? '';
  const isUsed = (rule: CSSRule): rule is CSSFontFaceRule => {
    if (!rule.cssText.startsWith('@font-face')) return false;
    const { style } = rule as CSSFontFaceRule;
    const family = style.getPropertyValue('font-family').replace(/["']/g, '');
    return markup.includes(family) && coversText(style.getPropertyValue('unicode-range'), text);
  };

  const ownSheets = [...document.styleSheets].filter(({ href }) => !href || new URL(href).origin === location.origin);
  const files = ownSheets.flatMap((sheet) =>
    [...sheet.cssRules].filter(isUsed).map((rule) => includeFile(rule.cssText, sheet.href ?? document.baseURI))
  );
  return (await Promise.all(files)).join('\n');
}

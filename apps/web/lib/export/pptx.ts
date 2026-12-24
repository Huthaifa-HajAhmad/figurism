import { strToU8, zipSync } from 'fflate';

/** PowerPoint counts lengths in EMU: 914,400 for each inch, and 9,525 for each pixel at 96 DPI. */
const EMU_PER_PIXEL = 9525;
/** A wide slide (16:9), as in new presentations. */
const SLIDE = { width: 12_192_000, height: 6_858_000 };
const MARGIN = 360_000;

const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const NAMESPACES = `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${OFFICE}" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`;
const TYPE = 'application/vnd.openxmlformats-officedocument';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

export interface SlidePicture {
  /** The figure as shapes. PowerPoint 2016 and later show it, and can turn it into shapes that the user can change. */
  svg: string;
  /** The same figure as pixels, for programs that cannot read SVG. */
  png: Uint8Array;
  /** The size on the page, in pixels. */
  size: { width: number; height: number };
  title: string;
  /** The text for screen readers. */
  description: string;
}

/** Characters that XML does not allow at all are removed, the others are written in their safe form. */
const escapeXml = (text: string) =>
  text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The figure fills the slide as far as its shape allows, and stands in the middle. */
export function placeOnSlide({ width, height }: SlidePicture['size']) {
  const scale = Math.min((SLIDE.width - 2 * MARGIN) / (width * EMU_PER_PIXEL), (SLIDE.height - 2 * MARGIN) / (height * EMU_PER_PIXEL));
  const [cx, cy] = [width, height].map((length) => Math.round(length * EMU_PER_PIXEL * scale));
  return { x: Math.round((SLIDE.width - cx) / 2), y: Math.round((SLIDE.height - cy) / 2), cx, cy };
}

const relations = (list: [type: string, target: string][]) =>
  `${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${list
    .map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${OFFICE}/${type}" Target="${target}"/>`)
    .join('')}</Relationships>`;

const GROUP = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';

function slideXml({ size, title, description }: SlidePicture): string {
  const { x, y, cx, cy } = placeOnSlide(size);
  const svgPicture = '<a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="rId3"/></a:ext>';
  return `${HEAD}<p:sld ${NAMESPACES}><p:cSld><p:spTree>${GROUP}<p:pic>`
    + `<p:nvPicPr><p:cNvPr id="2" name="${escapeXml(title)}" descr="${escapeXml(description)}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>`
    + `<p:blipFill><a:blip r:embed="rId2"><a:extLst>${svgPicture}</a:extLst></a:blip><a:stretch><a:fillRect/></a:stretch></p:blipFill>`
    + `<p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>`
    + '</p:pic></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
}

const COLORS = Object.entries({
  dk1: '000000', lt1: 'FFFFFF', dk2: '44546A', lt2: 'E7E6E6', accent1: '4472C4', accent2: 'ED7D31', accent3: 'A5A5A5',
  accent4: 'FFC000', accent5: '5B9BD5', accent6: '70AD47', hlink: '0563C1', folHlink: '954F72',
}).map(([name, color]) => `<a:${name}><a:srgbClr val="${color}"/></a:${name}>`).join('');
const FONT = '<a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/>';
const FILL = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
const three = (part: string) => part.repeat(3);

const THEME = `${HEAD}<a:theme ${NAMESPACES} name="Figure"><a:themeElements><a:clrScheme name="Figure">${COLORS}</a:clrScheme>`
  + `<a:fontScheme name="Figure"><a:majorFont>${FONT}</a:majorFont><a:minorFont>${FONT}</a:minorFont></a:fontScheme>`
  + `<a:fmtScheme name="Figure"><a:fillStyleLst>${three(FILL)}</a:fillStyleLst><a:lnStyleLst>${three(`<a:ln>${FILL}</a:ln>`)}</a:lnStyleLst>`
  + `<a:effectStyleLst>${three('<a:effectStyle><a:effectLst/></a:effectStyle>')}</a:effectStyleLst><a:bgFillStyleLst>${three(FILL)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;

const COLOR_MAP = '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>';
const EMPTY_SLIDE = `<p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:effectLst/></p:bgPr></p:bg><p:spTree>${GROUP}</p:spTree></p:cSld>`;

const CONTENT_TYPES = `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`
  + '<Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="svg" ContentType="image/svg+xml"/>'
  + [['presentation', 'presentation.main'], ['slideMasters/slideMaster1', 'slideMaster'], ['slideLayouts/slideLayout1', 'slideLayout'], ['slides/slide1', 'slide']]
    .map(([path, type]) => `<Override PartName="/ppt/${path}.xml" ContentType="${TYPE}.presentationml.${type}+xml"/>`).join('')
  + `<Override PartName="/ppt/theme/theme1.xml" ContentType="${TYPE}.theme+xml"/></Types>`;

/** Writes a PowerPoint file with one slide that shows the figure. A PowerPoint file is a ZIP file with XML parts. */
export function encodePptx(picture: SlidePicture): Uint8Array<ArrayBuffer> {
  const parts: Record<string, string> = {
    '[Content_Types].xml': CONTENT_TYPES,
    '_rels/.rels': relations([['officeDocument', 'ppt/presentation.xml']]),
    'ppt/presentation.xml': `${HEAD}<p:presentation ${NAMESPACES}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>`
      + `<p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="${SLIDE.width}" cy="${SLIDE.height}"/><p:notesSz cx="${SLIDE.height}" cy="${SLIDE.width}"/></p:presentation>`,
    'ppt/_rels/presentation.xml.rels': relations([['slideMaster', 'slideMasters/slideMaster1.xml'], ['slide', 'slides/slide1.xml'], ['theme', 'theme/theme1.xml']]),
    'ppt/slideMasters/slideMaster1.xml': `${HEAD}<p:sldMaster ${NAMESPACES}>${EMPTY_SLIDE}${COLOR_MAP}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
    'ppt/slideMasters/_rels/slideMaster1.xml.rels': relations([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']]),
    'ppt/slideLayouts/slideLayout1.xml': `${HEAD}<p:sldLayout ${NAMESPACES} type="blank"><p:cSld name="Blank"><p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels': relations([['slideMaster', '../slideMasters/slideMaster1.xml']]),
    'ppt/slides/slide1.xml': slideXml(picture),
    'ppt/slides/_rels/slide1.xml.rels': relations([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['image', '../media/figure.png'], ['image', '../media/figure.svg']]),
    'ppt/theme/theme1.xml': THEME,
    'ppt/media/figure.svg': picture.svg,
  };
  const files = Object.fromEntries(Object.entries(parts).map(([path, text]) => [path, strToU8(text)]));
  return zipSync({ ...files, 'ppt/media/figure.png': [picture.png, { level: 0 }] }) as Uint8Array<ArrayBuffer>;
}

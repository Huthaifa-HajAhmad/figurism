import { readFigureFonts } from './figure-fonts';
import { readSize } from './svg-file';

/** CSS counts 96 pixels for each inch. */
const SCREEN_DPI = 96;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The browser could not draw the figure.'));
    image.src = url;
  });
}

async function toPictureSource(svg: SVGSVGElement): Promise<Blob> {
  const picture = svg.cloneNode(true) as SVGSVGElement;
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = await readFigureFonts(svg);
  picture.prepend(style);
  return new Blob([new XMLSerializer().serializeToString(picture)], { type: 'image/svg+xml;charset=utf-8' });
}

/** Draws the chart as pixels on white, in the browser, so the file looks like the screen and no data is sent anywhere. */
export async function rasterize(svg: SVGSVGElement, dpi: number): Promise<CanvasRenderingContext2D> {
  const { width, height } = readSize(svg);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((width * dpi) / SCREEN_DPI);
  canvas.height = Math.round((height * dpi) / SCREEN_DPI);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser has no memory left for a picture of this size.');

  const url = URL.createObjectURL(await toPictureSource(svg));
  try {
    const image = await loadImage(url);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }
  return context;
}

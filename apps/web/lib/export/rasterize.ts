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

/** Draws the chart as pixels on white, in the browser, so the file looks like the screen and no data is sent anywhere. */
export async function rasterize(svg: SVGSVGElement, dpi: number): Promise<CanvasRenderingContext2D> {
  const { width, height } = readSize(svg);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((width * dpi) / SCREEN_DPI);
  canvas.height = Math.round((height * dpi) / SCREEN_DPI);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser has no memory left for a picture of this size.');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  // Some browsers, such as Safari, draw nothing on a canvas that is too large, and would save an empty picture.
  if (context.getImageData(0, 0, 1, 1).data[3] === 0) throw new Error('The picture is too large for this browser.');

  const source = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([source], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    context.drawImage(await loadImage(url), 0, 0, canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }
  return context;
}

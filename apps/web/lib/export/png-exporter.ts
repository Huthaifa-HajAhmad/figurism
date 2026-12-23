export function exportSvgToString(svgElement: SVGSVGElement): string {
  const serializer = new XMLSerializer();
  return serializer.serializeToString(svgElement);
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface ExportOptions {
  fileName?: string;
  dpi?: number;
  scale?: number;
}

export async function rasterizeSvgClientSide(
  svgString: string,
  width: number,
  height: number,
  dpi: number = 300
): Promise<Blob> {
  const scale = dpi / 96;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas 2d context');

  ctx.scale(scale, scale);

  const img = new Image();
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  await new Promise<void>((resolve, reject) => {
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Canvas toBlob failed'));
    }, 'image/png');
  });
}

export async function exportSvgToPng(
  svgElement: SVGSVGElement,
  options: ExportOptions = {}
): Promise<void> {
  const { fileName = 'export.png', dpi = 300, scale = 1 } = options;
  const svgString = exportSvgToString(svgElement);
  const width = parseFloat(svgElement.getAttribute('width') || '800') || 800;
  const height = parseFloat(svgElement.getAttribute('height') || '600') || 600;

  try {
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        svg: svgString,
        format: 'png',
        dpi: Math.round(dpi * scale),
        fileName,
      }),
    });

    if (response.ok) {
      const blob = await response.blob();
      downloadBlob(blob, fileName);
      return;
    }
  } catch {
    // Backend API unavailable, proceed to client-side fallback
  }

  // Fallback to client-side high-DPI rasterization
  try {
    const blob = await rasterizeSvgClientSide(svgString, width, height, Math.round(dpi * scale));
    downloadBlob(blob, fileName);
  } catch (err) {
    console.error('Error during client-side PNG export fallback:', err);
    throw err;
  }
}


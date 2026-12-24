/** Rasterizador de SVG (+ filtros activos) a PNG transparente sobre Canvas oculto. */
import type { Rasterizer } from '../core/export/toPng';

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo cargar el SVG en la imagen para rasterizar.'));
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo codificar el lienzo como PNG.'));
    }, 'image/png');
  });
}

/** Implementación de Rasterizer<Blob> para el navegador con fondo transparente. */
export function createCanvasRasterizer(): Rasterizer<Blob> {
  return {
    async rasterize(svg: string, width: number, height: number): Promise<Blob> {
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      try {
        const img = await loadImage(url);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Contexto 2D no disponible en canvas.');
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        return await canvasToBlob(canvas);
      } finally {
        URL.revokeObjectURL(url);
      }
    },
  };
}

/** Medidor preciso de BBox usando un SVG oculto y `getBBox()` del DOM. */
import type { BBox, MeasureFn } from '../core/svg';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Devuelve un `MeasureFn` seguro; si el DOM no está disponible o falla, retorna null (fallback puro). */
export function createDomMeasurer(): MeasureFn {
  return (svgBody: string): BBox | null => {
    if (typeof document === 'undefined' || !document.body) return null;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'fixed';
    svg.style.left = '-99999px';
    svg.style.top = '-99999px';
    svg.style.visibility = 'hidden';

    const g = document.createElementNS(SVG_NS, 'g');
    g.innerHTML = svgBody;
    svg.appendChild(g);
    document.body.appendChild(svg);

    try {
      const box = g.getBBox();
      if (!Number.isFinite(box.width) || !Number.isFinite(box.height)) return null;
      if (box.width === 0 && box.height === 0) return null;
      return { x: box.x, y: box.y, width: box.width, height: box.height };
    } catch {
      return null;
    } finally {
      svg.remove();
    }
  };
}

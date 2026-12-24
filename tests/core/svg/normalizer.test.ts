import { describe, expect, it } from 'vitest';
import { normalizeSvg } from '../../../src/core/svg/normalizer';
import { parseXml } from '../../../src/core/svg/xml';

const INKSCAPE_STROKE = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"
     xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"
     viewBox="0 0 210 297">
  <metadata><rdf:RDF>Basura de editor</rdf:RDF></metadata>
  <sodipodi:namedview inkscape:zoom="1.5" />
  <g inkscape:label="Capa 1" inkscape:groupmode="layer">
    <path style="fill:none;stroke:#ff3300;stroke-width:4.5;stroke-linecap:round"
          d="M 100 100 l 40 0 l -20 40 z" />
  </g>
</svg>`;

const ILLUSTRATOR_FILL = `<svg viewBox="0 0 64 64">
  <script>alert('xss')</script>
  <polygon points="32,4 60,56 4,56" fill="#2244aa" onclick="evil()" />
</svg>`;

describe('core/svg · normalizer', () => {
  it('limpia metadatos de Inkscape, detecta stroke, aplica currentColor y non-scaling-stroke', () => {
    const res = normalizeSvg(INKSCAPE_STROKE);
    expect(res.kind).toBe('stroke');
    expect(res.bbox).toEqual({ x: 100, y: 100, width: 40, height: 40 });
    expect(res.body).not.toContain('metadata');
    expect(res.body).not.toContain('sodipodi');
    expect(res.body).not.toContain('inkscape');
    expect(res.body).not.toContain('#ff3300');
    expect(res.body).not.toContain('stroke-width');
    expect(res.body).toContain('stroke="currentColor"');
    expect(res.body).toContain('vector-effect="non-scaling-stroke"');
    // Escala: target=88, maxDim=40 → scale=2.2, centro (120,120) → tx = 50 - 120*2.2 = -214
    expect(res.body).toContain('translate(-214 -214) scale(2.2)');
  });

  it('limpia script/onclick de Illustrator, detecta fill y convierte color a currentColor', () => {
    const res = normalizeSvg(ILLUSTRATOR_FILL);
    expect(res.kind).toBe('fill');
    expect(res.body).not.toContain('script');
    expect(res.body).not.toContain('onclick');
    expect(res.body).not.toContain('#2244aa');
    expect(res.body).toContain('fill="currentColor"');
    expect(res.body).not.toContain('non-scaling-stroke');
    expect(parseXml(res.body)?.tag).toBe('g');
  });

  it('hereda fill/stroke del <svg> raíz y soporta transformaciones en <g>', () => {
    const svg = `<svg fill="none" stroke="#00ff00">
      <g transform="translate(10 20) scale(2)">
        <circle cx="5" cy="5" r="5" />
      </g>
    </svg>`;
    const res = normalizeSvg(svg);
    expect(res.kind).toBe('stroke');
    // Círculo [0..10] escalado ×2 → [0..20], trasladado (10,20) → x:[10..30], y:[20..40]
    expect(res.bbox).toEqual({ x: 10, y: 20, width: 20, height: 20 });
  });

  it('permite inyectar un medidor externo (measure) para el BBox', () => {
    const svg = '<svg viewBox="0 0 100 100"><path d="M 0 0 L 10 10" fill="#000"/></svg>';
    const res = normalizeSvg(svg, {
      padding: 10,
      measure: () => ({ x: 0, y: 0, width: 40, height: 40 }),
    });
    expect(res.bbox).toEqual({ x: 0, y: 0, width: 40, height: 40 });
    expect(res.body).toContain('translate(10 10) scale(2)');
  });

  it('maneja comandos de path complejos (H, V, C, Q, A)', () => {
    const svg = '<svg><path d="M 10 10 H 50 V 30 Q 60 40 50 50 C 40 60 20 60 10 50 A 10 10 0 0 1 10 10 Z" fill="#111"/></svg>';
    const res = normalizeSvg(svg);
    expect(res.bbox.width).toBeGreaterThanOrEqual(40);
    expect(res.bbox.height).toBeGreaterThanOrEqual(40);
  });

  it('rechaza SVGs inválidos o sin elementos gráficos', () => {
    expect(() => normalizeSvg('no es xml')).toThrow();
    expect(() => normalizeSvg('<svg><metadata/></svg>')).toThrow();
    expect(() => normalizeSvg('<svg><path style="display:none" d="M0 0L10 10"/></svg>')).toThrow();
  });
});

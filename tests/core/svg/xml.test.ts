import { describe, expect, it } from 'vitest';
import { decodeEntities, escapeAttr, parseXml, serializeXml } from '../../../src/core/svg/xml';

describe('core/svg · xml', () => {
  it('parsea SVG con prólogo, comentarios, DOCTYPE y elementos anidados', () => {
    const raw = `<?xml version="1.0" encoding="UTF-8"?>
      <!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">
      <!-- comentario de prueba -->
      <svg viewBox="0 0 100 100" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape">
        <g id='capa1'><path d="M 10 10 L 90 90" /></g>
      </svg>`;
    const root = parseXml(raw);
    expect(root?.tag).toBe('svg');
    expect(root?.attrs.viewBox).toBe('0 0 100 100');
    expect(root?.children[0]?.tag).toBe('g');
    expect(root?.children[0]?.attrs.id).toBe('capa1');
    expect(root?.children[0]?.children[0]?.attrs.d).toBe('M 10 10 L 90 90');
  });

  it('decodifica entidades y escapa atributos correctamente', () => {
    expect(decodeEntities('&lt;a &amp; &quot;b&quot; &#65; &#x42;&gt;')).toBe('<a & "b" A B>');
    expect(escapeAttr('a & "b" <c>')).toBe('a &amp; &quot;b&quot; &lt;c&gt;');
  });

  it('serializa y vuelve a parsear de forma estable', () => {
    const xml = '<g transform="translate(10 20)"><circle cx="50" cy="50" r="30"/><path d="M0 0L10 10"/></g>';
    const parsed = parseXml(xml);
    expect(parsed).not.toBeNull();
    expect(serializeXml(parsed!)).toBe(xml);
  });

  it('devuelve null ante entrada vacía o sin etiquetas', () => {
    expect(parseXml('')).toBeNull();
    expect(parseXml('solo texto sin xml')).toBeNull();
  });
});

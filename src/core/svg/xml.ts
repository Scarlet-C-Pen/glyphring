/** Mini parser y serializador XML puro (sin DOMParser) orientado a SVGs. */

export interface XmlElement {
  tag: string;
  attrs: Record<string, string>;
  children: XmlElement[];
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[\da-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, code: string) => {
    if (code.startsWith('#x')) return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code.startsWith('#')) return String.fromCodePoint(parseInt(code.slice(1), 10));
    return ENTITIES[code] ?? m;
  });
}

export function escapeAttr(v: string): string {
  return v
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  for (const m of raw.matchAll(re)) {
    const name = m[1];
    if (!name) continue;
    attrs[name] = decodeEntities(m[2] ?? m[3] ?? '');
  }
  return attrs;
}

/** Elimina comentarios, declaraciones XML, DOCTYPE y secciones CDATA. */
function stripProlog(input: string): string {
  return input
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '');
}

const TAG_RE = /<(\/?)([:\w-]+)((?:\s+[:\w-]+\s*=\s*(?:"[^"]*"|'[^']*')|\s+[:\w-]+)*)\s*(\/?)>/g;

/** Parsea una cadena XML/SVG y devuelve el primer elemento raíz (o null). */
export function parseXml(input: string): XmlElement | null {
  const cleaned = stripProlog(input);
  const stack: XmlElement[] = [];
  let root: XmlElement | null = null;

  for (const m of cleaned.matchAll(TAG_RE)) {
    const isClosing = m[1] === '/';
    const tag = m[2] ?? '';
    const attrStr = m[3] ?? '';
    const isSelfClosing = m[4] === '/';

    if (isClosing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i]?.tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const el: XmlElement = { tag, attrs: parseAttrs(attrStr), children: [] };
    const parent = stack[stack.length - 1];
    if (parent) parent.children.push(el);
    else if (!root) root = el;

    if (!isSelfClosing) stack.push(el);
  }

  return root;
}

/** Serializa un elemento XML/SVG a string compacto. */
export function serializeXml(el: XmlElement): string {
  const attrs = Object.entries(el.attrs)
    .map(([k, v]) => ` ${k}="${escapeAttr(v)}"`)
    .join('');
  if (el.children.length === 0) return `<${el.tag}${attrs}/>`;
  return `<${el.tag}${attrs}>${el.children.map(serializeXml).join('')}</${el.tag}>`;
}

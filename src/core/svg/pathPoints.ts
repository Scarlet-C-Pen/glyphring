/** Extrae puntos clave (vértices y puntos de control) de un atributo SVG `d`. */
import type { Point } from '../types/layout';

const TOKEN_RE = /[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g;

/** Número de argumentos numéricos por comando SVG. */
const ARITY: Record<string, number> = {
  M: 2, L: 2, T: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0,
};

/**
 * Parsea `d` y devuelve puntos suficientes para construir una envolvente conservadora.
 * Soporta comandos absolutos y relativos: M/L/H/V/C/S/Q/T/A/Z.
 */
export function extractPathPoints(d: string): Point[] {
  const tokens = d.match(TOKEN_RE) ?? [];
  const pts: Point[] = [];
  let i = 0;
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;

  const num = (): number => Number(tokens[i++] ?? 0);
  const push = (x: number, y: number) => pts.push({ x, y });

  while (i < tokens.length) {
    const t = tokens[i]!;
    if (/^[a-zA-Z]$/.test(t)) {
      cmd = t;
      i++;
      if (cmd === 'Z' || cmd === 'z') {
        cx = sx;
        cy = sy;
        continue;
      }
    }
    const upper = cmd.toUpperCase();
    const rel = cmd !== upper;
    const arity = ARITY[upper];
    if (arity === undefined || arity === 0 || i + arity > tokens.length) break;

    if (upper === 'M' || upper === 'L' || upper === 'T') {
      const nx = num() + (rel ? cx : 0);
      const ny = num() + (rel ? cy : 0);
      cx = nx;
      cy = ny;
      if (upper === 'M') {
        sx = cx;
        sy = cy;
        cmd = rel ? 'l' : 'L';
      }
      push(cx, cy);
    } else if (upper === 'H') {
      cx = num() + (rel ? cx : 0);
      push(cx, cy);
    } else if (upper === 'V') {
      cy = num() + (rel ? cy : 0);
      push(cx, cy);
    } else if (upper === 'C' || upper === 'S' || upper === 'Q') {
      const pairs = arity / 2;
      for (let p = 0; p < pairs; p++) {
        const px = num() + (rel ? cx : 0);
        const py = num() + (rel ? cy : 0);
        push(px, py);
        if (p === pairs - 1) {
          cx = px;
          cy = py;
        }
      }
    } else if (upper === 'A') {
      const rx = Math.abs(num());
      const ry = Math.abs(num());
      i += 3; // rotation, large-arc-flag, sweep-flag
      const nx = num() + (rel ? cx : 0);
      const ny = num() + (rel ? cy : 0);
      const mx = (cx + nx) / 2;
      const my = (cy + ny) / 2;
      const r = Math.max(rx, ry);
      // Cota conservadora alrededor del arco y los extremos
      push(nx, ny);
      if (r > 0) {
        push(mx - r, my - r);
        push(mx + r, my + r);
      }
      cx = nx;
      cy = ny;
    }
  }
  return pts;
}

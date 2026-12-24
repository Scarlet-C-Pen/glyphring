/** Cálculo puro de BBox (sin DOM) con soporte para transformaciones 2D básicas. */
import type { Point } from '../types/layout';
import type { XmlElement } from './xml';
import { extractPathPoints } from './pathPoints';

export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Matriz afín 2D en orden SVG: [a, b, c, d, e, f]. */
type Mat = readonly [number, number, number, number, number, number];
const ID: Mat = [1, 0, 0, 1, 0, 0];

const mul = (m1: Mat, m2: Mat): Mat => [
  m1[0] * m2[0] + m1[2] * m2[1],
  m1[1] * m2[0] + m1[3] * m2[1],
  m1[0] * m2[2] + m1[2] * m2[3],
  m1[1] * m2[2] + m1[3] * m2[3],
  m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
  m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
];

const applyMat = (m: Mat, p: Point): Point => ({
  x: m[0] * p.x + m[2] * p.y + m[4],
  y: m[1] * p.x + m[3] * p.y + m[5],
});

function parseTransform(raw: string | undefined): Mat {
  if (!raw) return ID;
  let m: Mat = ID;
  for (const match of raw.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const fn = match[1]?.toLowerCase();
    const args = (match[2] ?? '').match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)?.map(Number) ?? [];
    if (fn === 'translate') {
      m = mul(m, [1, 0, 0, 1, args[0] ?? 0, args[1] ?? 0]);
    } else if (fn === 'scale') {
      const sx = args[0] ?? 1;
      m = mul(m, [sx, 0, 0, args[1] ?? sx, 0, 0]);
    } else if (fn === 'rotate') {
      const rad = ((args[0] ?? 0) * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const cx = args[1] ?? 0;
      const cy = args[2] ?? 0;
      const rot: Mat = [cos, sin, -sin, cos, 0, 0];
      m = cx || cy ? mul(mul(mul(m, [1, 0, 0, 1, cx, cy]), rot), [1, 0, 0, 1, -cx, -cy]) : mul(m, rot);
    } else if (fn === 'matrix' && args.length >= 6) {
      m = mul(m, [args[0]!, args[1]!, args[2]!, args[3]!, args[4]!, args[5]!]);
    }
  }
  return m;
}

const num = (v: string | undefined, def = 0): number => {
  const n = Number.parseFloat(v ?? '');
  return Number.isFinite(n) ? n : def;
};

function shapePoints(el: XmlElement): Point[] {
  const a = el.attrs;
  switch (el.tag) {
    case 'path':
      return a.d ? extractPathPoints(a.d) : [];
    case 'circle': {
      const cx = num(a.cx), cy = num(a.cy), r = Math.abs(num(a.r));
      return [{ x: cx - r, y: cy - r }, { x: cx + r, y: cy + r }];
    }
    case 'ellipse': {
      const cx = num(a.cx), cy = num(a.cy), rx = Math.abs(num(a.rx)), ry = Math.abs(num(a.ry));
      return [{ x: cx - rx, y: cy - ry }, { x: cx + rx, y: cy + ry }];
    }
    case 'line':
      return [{ x: num(a.x1), y: num(a.y1) }, { x: num(a.x2), y: num(a.y2) }];
    case 'rect': {
      const x = num(a.x), y = num(a.y), w = Math.abs(num(a.width)), h = Math.abs(num(a.height));
      return [{ x, y }, { x: x + w, y: y + h }];
    }
    case 'polyline':
    case 'polygon': {
      const nums = (a.points ?? '').match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g)?.map(Number) ?? [];
      const out: Point[] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) out.push({ x: nums[i]!, y: nums[i + 1]! });
      return out;
    }
    default:
      return [];
  }
}

function collectPoints(el: XmlElement, parent: Mat, acc: Point[]): void {
  const mat = mul(parent, parseTransform(el.attrs.transform));
  for (const p of shapePoints(el)) acc.push(applyMat(mat, p));
  for (const child of el.children) collectPoints(child, mat, acc);
}

/** Parsea un atributo `viewBox="x y w h"`. */
export function parseViewBox(raw: string | undefined): BBox | null {
  if (!raw) return null;
  const nums = raw.trim().split(/[\s,]+/).map(Number);
  if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n))) return null;
  const [x, y, width, height] = nums as [number, number, number, number];
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

/** Calcula el BBox conservador de un conjunto de elementos SVG. */
export function computeTreeBBox(elements: readonly XmlElement[]): BBox | null {
  const pts: Point[] = [];
  for (const el of elements) collectPoints(el, ID, pts);
  if (pts.length === 0) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

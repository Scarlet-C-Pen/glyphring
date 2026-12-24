import type { Direction, Point } from '../types/layout';

/**
 * Convenciones: sistema de coordenadas SVG (y hacia abajo), ángulos en grados.
 * -90° = las 12 en punto; ángulos crecientes giran en sentido horario en pantalla.
 */

export const toRad = (deg: number): number => (deg * Math.PI) / 180;
export const toDeg = (rad: number): number => (rad * 180) / Math.PI;

/** Normaliza un ángulo al rango [0, 360). */
export function normalizeAngle(deg: number): number {
  const a = deg % 360;
  return a < 0 ? a + 360 : a + 0; // "+ 0" evita -0
}

export function polarToCartesian(center: Point, radius: number, angleDeg: number): Point {
  const a = toRad(angleDeg);
  return { x: center.x + radius * Math.cos(a), y: center.y + radius * Math.sin(a) };
}

export function cartesianToPolar(center: Point, p: Point): { radius: number; angle: number } {
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return { radius: Math.hypot(dx, dy), angle: normalizeAngle(toDeg(Math.atan2(dy, dx))) };
}

export const directionSign = (dir: Direction): 1 | -1 => (dir === 'cw' ? 1 : -1);

/** Ángulo del i-ésimo de n puntos equiespaciados, partiendo de `start` en la dirección dada. */
export function angleAt(i: number, n: number, start: number, dir: Direction): number {
  if (n <= 0) return start;
  return start + directionSign(dir) * (360 * i) / n;
}

/** Cuerda entre dos vecinos de un anillo con n nodos (Infinity si n ≤ 1). */
export function neighborChord(radius: number, n: number): number {
  return n > 1 ? 2 * radius * Math.sin(Math.PI / n) : Number.POSITIVE_INFINITY;
}

/** Cuerda subtendida por un paso angular dado en grados. */
export function chordForStep(radius: number, stepDeg: number): number {
  return stepDeg >= 360 ? Number.POSITIVE_INFINITY : 2 * Math.max(0, radius) * Math.sin(toRad(stepDeg) / 2);
}

export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

import { describe, expect, it } from 'vitest';
import {
  angleAt,
  cartesianToPolar,
  neighborChord,
  normalizeAngle,
  polarToCartesian,
} from '../../../src/core/layout/geometry';

const C = { x: 500, y: 500 };
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('geometry', () => {
  it('-90° apunta a las 12 en punto (arriba en SVG)', () => {
    const p = polarToCartesian(C, 100, -90);
    close(p.x, 500);
    close(p.y, 400);
  });

  it('sentido horario: el 2.º de 4 nodos queda a las 3 en punto', () => {
    const p = polarToCartesian(C, 100, angleAt(1, 4, -90, 'cw'));
    close(p.x, 600);
    close(p.y, 500);
  });

  it('sentido antihorario: el 2.º de 4 nodos queda a las 9 en punto', () => {
    const p = polarToCartesian(C, 100, angleAt(1, 4, -90, 'ccw'));
    close(p.x, 400);
    close(p.y, 500);
  });

  it('normalizeAngle lleva cualquier ángulo a [0, 360)', () => {
    expect(normalizeAngle(-90)).toBe(270);
    expect(normalizeAngle(720)).toBe(0);
    expect(normalizeAngle(-360)).toBe(0);
  });

  it('polar ↔ cartesiano son inversas', () => {
    const p = polarToCartesian(C, 123, 37);
    const back = cartesianToPolar(C, p);
    close(back.radius, 123);
    close(back.angle, 37);
  });

  it('cuerda entre vecinos', () => {
    close(neighborChord(100, 6), 100); // hexágono regular
    expect(neighborChord(100, 1)).toBe(Number.POSITIVE_INFINITY);
  });
});

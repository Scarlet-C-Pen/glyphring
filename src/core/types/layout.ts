/** Tipos del motor de layout: coordenadas, anillos y colocación final de cada glifo. */

export interface Point {
  x: number;
  y: number;
}

export type Direction = 'cw' | 'ccw';
export type CompoundMode = 'radial' | 'cluster' | 'arc';
/** radial: "inward" apila del borde hacia el centro; "outward" al revés. */
export type RadialOrder = 'inward' | 'outward';

export interface LayoutConfig {
  /** Lado del viewBox cuadrado del sello. */
  size: number;
  /** Radio del anillo exterior. */
  outerRadius: number;
  /** Radio mínimo permitido para un anillo interior. */
  minRadius: number;
  /** Máximo de nodos en el anillo exterior (los interiores escalan proporcionalmente). */
  maxPerRing: number;
  /** Separación radial entre anillos concéntricos. */
  ringGap: number;
  /** Tamaño máximo (lado) de un glifo. */
  glyphSize: number;
  /** Ángulo inicial en grados (-90 = las 12 en punto). */
  startAngle: number;
  direction: Direction;
  compoundMode: CompoundMode;
  radialOrder: RadialOrder;
  /** Orienta cada glifo hacia afuera del círculo. */
  rotateGlyphs: boolean;
  /** Dibuja aros guía en las trayectorias de los anillos. */
  showGuides: boolean;
  /** Dibuja aros decorativos interiores (borde interior y anillos concéntricos internos). */
  showInnerRings: boolean;
}

export interface RingSpec {
  index: number;
  radius: number;
  /** Nodos que caben como máximo en este anillo. */
  capacity: number;
  /** Nodos realmente asignados. */
  nodeCount: number;
  /** Índice (en el AST) del primer nodo de este anillo. */
  startNode: number;
  /** Lado máximo de un glifo simple en este anillo (garantiza no encimar). */
  slotSize: number;
  /** Profundidad radial disponible para compuestos. */
  band: number;
}

/** Centro de un nodo principal sobre su anillo. */
export interface NodeAnchor extends Point {
  nodeIndex: number;
  ringIndex: number;
  radius: number;
  /** Ángulo en grados. */
  angle: number;
  /** Paso angular entre nodos de su anillo (grados). */
  step: number;
  slotSize: number;
  band: number;
}

export interface Placement extends Point {
  nodeIndex: number;
  partIndex: number;
  ringIndex: number;
  glyphId: string | null;
  token: string;
  /** Lado del cuadrado donde se dibuja el glifo (viewBox 0 0 100 100 escalado). */
  size: number;
  /** Rotación en grados. */
  rotation: number;
}

export interface ResolvedRingModifier {
  ringIndex: number;
  kind: string;
  ruleId: string;
}

export interface SealLayout {
  config: LayoutConfig;
  center: Point;
  rings: RingSpec[];
  anchors: NodeAnchor[];
  placements: Placement[];
  ringModifiers: ResolvedRingModifier[];
}

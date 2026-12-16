type Box = { x: number; y: number; w: number; h: number };
import type { Dispatch } from './career';
export function chart(
  canvas: HTMLCanvasElement,
  area: number[],
  full: boolean,
): {
  p: CanvasRenderingContext2D;
  project: (x: number, y: number) => [number, number];
  w: number;
  h: number;
  annotate: (fits: (r: Box) => boolean, taken: Box[]) => void;
};
export function tactical(canvas: HTMLCanvasElement, f: Dispatch): void;

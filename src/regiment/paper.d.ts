import type { Dispatch } from './career';
export function chart(
  canvas: HTMLCanvasElement,
  area: number[],
  full: boolean,
): { p: CanvasRenderingContext2D; project: (x: number, y: number) => [number, number]; w: number; h: number };
export function tactical(canvas: HTMLCanvasElement, f: Dispatch): void;

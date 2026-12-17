export type CartonRegion = { x0: number; x1: number; y0: number; y1: number };
export type CartonFrameInfo = { u: number; ext: number };
export interface CartonApi {
  state: { q: number; reduced: boolean; region: CartonRegion };
  /** screen-space anchor points (canvas pixels) for the four callouts */
  anchors: { x: number; y: number; v: number }[];
  /** screen-space bounds of the carton in canvas pixels */
  bbox: { minX: number; maxX: number; minY: number; maxY: number };
  resize(w: number, h: number): void;
  setColor(name: "brown" | "white"): void;
  markDirty(): void;
  /** springy secondary motion; returns true while something is still settling */
  advance(dt: number): boolean;
  pointer(x: number, y: number): void;
  /** draws a frame if anything changed; returns null when idle */
  frame(frameMs?: number, moving?: boolean): CartonFrameInfo | null;
  isDirty(): boolean;
  uOf(q: number): number;
  snapshot(q: number, size?: { w: number; h: number }): string;
  destroy(): void;
}
export function createCarton(opts: {
  canvasEl: HTMLCanvasElement;
  getAsset: (name: string) => Promise<ArrayBuffer>;
  hdriName?: string;
  onFail?: (e: unknown) => void;
  label?: { title: string; subtitle: string; footer: string };
  fonts?: { display: string; mono: string };
}): Promise<CartonApi | null>;

export interface HenApi {
  resize(w: number, h: number): void;
  update(dt: number): void;
  destroy(): void;
}
export function createHen(opts: {
  canvasEl: HTMLCanvasElement;
  heroEl: HTMLElement;
  sayEl: HTMLElement | null;
  getAsset: (name: string) => Promise<ArrayBuffer>;
  reduced: boolean;
  hdriName?: string;
}): Promise<HenApi | null>;

export interface Progress { stage: 'preprocess' | 'analyze' | 'render'; completed: number; total: number }
export interface Options {
  sort?: 'auto' | 'input'; detectWidth?: number; width?: number; gap?: number;
  format?: 'png' | 'jpeg'; quality?: number; maxBytes?: number; maxCanvasPixels?: number;
  signal?: AbortSignal; onProgress?: (progress: Progress) => void;
}
export interface Offsets {
  overlap?: number; cutBottom?: number; cutTop?: number | null; topChrome?: number;
  entryTop?: number; dir?: 'over' | 'under'; seamShift?: number;
}
export interface PreparedImage {
  file: Blob; w: number; h: number; thumb: { height: number };
  gray: { width: number; height: number; data: Uint8Array }; offs: Offsets;
  valid?: boolean; lowConfidence?: boolean; noOverlap?: boolean; score?: number;
  algo?: Offsets; detail?: Record<string, unknown>; verify?: Record<string, unknown>;
}
export interface Analysis { items: PreparedImage[]; profile: Record<string, unknown> | null }
export interface Result {
  blob: Blob; width: number; height: number; requestedWidth: number;
  quality: number; scaled: boolean; limitExceeded: boolean;
}
export function sortFiles<T extends Blob>(files: Iterable<T> | ArrayLike<T>): T[];
export function preprocess(files: Iterable<Blob> | ArrayLike<Blob>, options?: Options): Promise<PreparedImage[]>;
export function analyze(images: PreparedImage[], options?: Pick<Options, 'signal' | 'onProgress'>): Promise<Analysis>;
export function createLayout(analysis: Analysis, width: number, gap?: number): {
  width: number; height: number; rows: { y: number; srcY: number; srcH: number; drawH: number; scale: number }[];
};
export function render(analysis: Analysis, options?: Options): Promise<Result>;
export function stitch(files: Iterable<Blob> | ArrayLike<Blob>, options?: Options): Promise<Result & { analysis: Analysis }>;
/** Low-level original algorithm; prefer the typed high-level API above. */
export const Core: Record<string, any>;

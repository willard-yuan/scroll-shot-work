import Core from './core.mjs';
import { analyze, sortFiles, validatePrepared } from './pipeline.mjs';
import { checkAbort, number, yieldTask } from './shared.mjs';
export { Core, analyze, sortFiles };

function canvas(width, height, read = false) {
  if (typeof document === 'undefined') throw new Error('Image processing requires a browser');
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d', { alpha: false, willReadFrequently: read });
  if (!ctx) { c.width = c.height = 0; throw new Error('Canvas 2D is unavailable'); }
  return { c, ctx };
}

async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file); } catch { /* Try the browser image decoder. */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Unsupported or corrupt image'));
      img.src = url;
    });
    return img;
  } finally { URL.revokeObjectURL(url); }
}

/** Decode sequentially, flatten transparency to white, cache only grayscale data. */
export async function preprocess(files, options = {}) {
  const width = Math.round(number(options.detectWidth ?? 480, 'detectWidth', 64, 1920));
  const input = options.sort === 'auto' ? sortFiles(files) : Array.from(files);
  if (!input.length) throw new TypeError('At least one image is required');
  const items = [];
  for (const [index, file] of input.entries()) {
    checkAbort(options.signal);
    if (!(file instanceof Blob) || !file.size || (file.type && !file.type.startsWith('image/'))) {
      throw new TypeError(`Invalid image at index ${index}`);
    }
    let image, surface;
    try {
      image = await decode(file);
      checkAbort(options.signal);
      const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
      number(w, 'image width', 1); number(h, 'image height', 1);
      const height = Math.max(1, Math.round(h * width / w));
      if (height * width > 16_777_216) throw new RangeError('Detection image is too large');
      surface = canvas(width, height, true);
      surface.ctx.fillStyle = '#fff';
      surface.ctx.fillRect(0, 0, width, height);
      surface.ctx.drawImage(image, 0, 0, width, height);
      const data = Core.toGray(surface.ctx.getImageData(0, 0, width, height).data, width, height);
      items.push({ file, w, h, thumb: { height: Math.max(1, Math.round(h * 720 / w)) },
        gray: { width, height, data }, offs: {} });
    } catch (cause) {
      checkAbort(options.signal);
      throw new Error(`Cannot prepare image ${index + 1} (${file.name || 'blob'}): ${cause.message}`, { cause });
    } finally {
      image?.close?.();
      if (surface) surface.c.width = surface.c.height = 0;
    }
    options.onProgress?.({ stage: 'preprocess', completed: index + 1, total: input.length });
    await yieldTask();
  }
  checkAbort(options.signal);
  validatePrepared(items);
  return items;
}

export function createLayout(analysis, width, gap = 0) {
  validatePrepared(analysis.items);
  width = Math.round(number(width, 'width', 1, 32767));
  number(gap, 'gap', 0, 10000);
  const dims = analysis.items.map(it => ({ w: width,
    h: Math.max(2, Math.round(it.h * width / it.w)), th: it.thumb.height }));
  return Core.layout(dims, analysis.items.map(it => it.offs), gap, {});
}

function allocate(width, height) {
  let surface;
  try {
    surface = canvas(width, height);
    surface.ctx.fillStyle = '#000';
    surface.ctx.fillRect(width - 1, height - 1, 1, 1);
    if (surface.ctx.getImageData(width - 1, height - 1, 1, 1).data[3] !== 255) throw new Error('Canvas limit');
    return surface;
  } catch {
    if (surface) surface.c.width = surface.c.height = 0;
    return null;
  }
}

/** Re-render after editing analysis.items[i].offs; all offsets use 720px-wide coordinates. */
export async function render(analysis, options = {}) {
  validatePrepared(analysis.items);
  const requestedWidth = Math.round(number(options.width ?? analysis.items[0].w, 'width', 1, 32767));
  const gap = number(options.gap ?? 0, 'gap', 0, 10000);
  const format = options.format ?? 'png';
  if (!['png', 'jpeg'].includes(format)) throw new TypeError('format must be png or jpeg');
  let quality = number(options.quality ?? 0.95, 'quality', 0, 1);
  const maxBytes = number(options.maxBytes ?? 0, 'maxBytes', 0);
  const maxPixels = number(options.maxCanvasPixels ?? 16_777_216, 'maxCanvasPixels', 1);
  let width = requestedWidth;
  let out;
  for (let attempt = 0; attempt < 30; attempt++) {
    checkAbort(options.signal);
    let layout, surface;
    for (let probe = 0; probe < 40; probe++) {
      layout = createLayout(analysis, width, gap * width / requestedWidth);
      if (width * layout.height <= maxPixels && layout.height <= 32767) surface = allocate(width, layout.height);
      if (surface) break;
      if (width === 1) throw new Error('Cannot allocate output canvas');
      width = Math.max(1, Math.floor(width * 0.85));
    }
    if (!surface) throw new Error('Cannot allocate output canvas');
    const { c, ctx } = surface;
    try {
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      for (const [i, item] of analysis.items.entries()) {
        checkAbort(options.signal);
        const image = await decode(item.file);
        try {
          checkAbort(options.signal);
          const row = layout.rows[i];
          const ratio = item.h / Math.max(2, Math.round(item.h * width / item.w));
          ctx.drawImage(image, 0, row.srcY * ratio, item.w, row.srcH * ratio,
            0, row.y, width, row.drawH);
        } finally { image.close?.(); }
        options.onProgress?.({ stage: 'render', completed: i + 1, total: analysis.items.length });
        await yieldTask();
      }
      checkAbort(options.signal);
      const blob = await new Promise(resolve => c.toBlob(resolve, `image/${format}`, quality));
      checkAbort(options.signal);
      if (!blob) throw new Error('Image encoding failed');
      out = { blob, width: c.width, height: c.height, requestedWidth, quality,
        scaled: c.width < requestedWidth, limitExceeded: maxBytes > 0 && blob.size > maxBytes };
    } finally { c.width = c.height = 0; }
    if (!out.limitExceeded) return out;
    if (format === 'jpeg' && quality > 0.5) quality = Math.max(0.5, quality - 0.1);
    else if (width > 1) width = Math.max(1, Math.floor(width * 0.85));
    else break;
  }
  return out;
}

export async function stitch(files, options = {}) {
  const prepared = await preprocess(files, options);
  const analysis = await analyze(prepared, options);
  const result = await render(analysis, options);
  return { ...result, analysis };
}

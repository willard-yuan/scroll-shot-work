import { preprocess, analyze, render, createLayout, type Analysis, type PreparedImage, type Result, type Offsets, type Progress } from '../../long-stitch/index.mjs';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = $<HTMLInputElement>('files');
const list = $('file-list');
const image = $<HTMLImageElement>('result-image');
const viewport = $('preview-viewport');
const stage = $('image-stage');
const joinDialog = $<HTMLDialogElement>('join-dialog');
const format = $<HTMLSelectElement>('format');
const widthField = $<HTMLInputElement>('width');
const sizeField = $<HTMLInputElement>('max-size');
const quality = $<HTMLInputElement>('quality');
const download = $<HTMLAnchorElement>('download');
type Entry = { id: number; file: File; url: string; prepared?: PreparedImage; error?: string };
let entries: Entry[] = [], nextId = 0;
let analysis: Analysis | null = null, result: Result | null = null;
let baseline: Offsets[] = [], manual = false, dirty = false, busy = false;
let previewURL: string | null = null, undo: { entry: Entry; index: number } | null = null;
let controller: AbortController | null = null, worker: Worker | null = null;
let zoom: number | null = null, dragging: number | null = null;
let editing: Analysis | null = null, selectedJoin = 1, previewRevision = 0;
let editedJoins = new Set<number>(), reviewed = new Set<number>();
let disposed = false;
const announce = (message = '') => { $('feedback').textContent = message; };
const trackStitch = (name: string, payload: Record<string, string | number | boolean>) => {
  const umami = (window as Window & { umami?: { track: (n: string, p: Record<string, string | number | boolean>) => void } }).umami;
  if (umami?.track) umami.track(name, { page: 'stitch', path: window.location.pathname, ...payload });
};
const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const friendlyError = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';
const needsReview = (i: number) => !!analysis && !reviewed.has(i) && !!(analysis.items[i].lowConfidence || analysis.items[i].noOverlap);

function validateEntries() {
  const reference = entries.find(e => e.prepared)?.prepared?.gray;
  for (const entry of entries) {
    if (entry.prepared) entry.error = reference && (entry.prepared.gray.width !== reference.width || entry.prepared.gray.height !== reference.height)
      ? 'Different screen proportions. Replace or remove this screenshot.' : undefined;
  }
}
function redrawList() {
  validateEntries();
  list.replaceChildren();
  entries.forEach((entry, index) => {
    const card = document.createElement('li');
    card.className = `file-card${entry.error ? ' invalid' : ''}`;
    card.draggable = !busy;
    card.dataset.id = String(entry.id);
    const number = document.createElement('span'); number.className = 'file-number'; number.textContent = String(index + 1).padStart(2, '0');
    const thumb = document.createElement('img'); thumb.src = entry.url; thumb.alt = `Screenshot ${index + 1}`; thumb.className = 'file-thumb'; thumb.loading = 'lazy';
    const detail = document.createElement('div'); detail.style.minWidth = '0';
    const name = document.createElement('p'); name.className = 'file-name'; name.textContent = entry.file.name; name.title = entry.file.name;
    const info = document.createElement('div'); info.className = entry.error ? 'file-error' : 'file-info';
    info.textContent = entry.error || (entry.prepared ? `${entry.prepared.w} × ${entry.prepared.h} · ${mb(entry.file.size)}` : 'Preparing…');
    const actions = document.createElement('div'); actions.className = 'file-actions';
    for (const [label, text, action, disabled] of [
      ['Move up', '↑', () => move(entry.id, index - 1), index === 0],
      ['Move down', '↓', () => move(entry.id, index + 1), index === entries.length - 1],
      ['Remove', '×', () => remove(entry.id), false],
    ] as const) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = text;
      button.setAttribute('aria-label', `${label}: screenshot ${index + 1}`); button.disabled = busy || disabled;
      button.onclick = action; actions.append(button);
    }
    detail.append(name, info, actions); card.append(number, thumb, detail); list.append(card);
  });
  $('file-count').textContent = String(entries.length);
  $('toggle-sources').hidden = entries.length === 0;
  $('dropzone').hidden = entries.length > 0;
  $('add-more').hidden = entries.length === 0;
  $('order-tools').hidden = entries.length < 2;
  $('undo-bar').hidden = !undo;
  refreshControls();
}
function refreshControls() {
  for (const id of ['add', 'add-more', 'reverse', 'sort', 'example', 'try-sample', 'undo', 'clear']) {
    ($<HTMLButtonElement>(id)).disabled = busy || (id === 'clear' && !entries.length);
  }
  input.disabled = busy;
  for (const el of [format, widthField, sizeField, quality]) el.disabled = busy;
  $<HTMLButtonElement>('stitch').disabled = busy || entries.length < 2 || entries.some(e => !e.prepared || e.error);
  $<HTMLButtonElement>('stitch').textContent = analysis ? 'Re-stitch Screenshots ↗' : 'Stitch Screenshots ↗';
  for (const id of ['fit', 'actual', 'zoom-in', 'zoom-out']) $<HTMLButtonElement>(id).disabled = !result;
  const ready = !!analysis && !!result && !dirty && !busy;
  download.hidden = !ready;
  $<HTMLButtonElement>('export').hidden = ready;
  $<HTMLButtonElement>('export').disabled = busy || !analysis;
  $<HTMLButtonElement>('export').textContent = analysis ? 'Update Export ↓' : 'Download PNG ↓';
  $('share').hidden = !ready || !canShare();
  $<HTMLButtonElement>('review').disabled = busy || !analysis;
  $('input-hint').textContent = entries.length === 1 ? 'Add another screenshot to stitch.' : entries.some(e => e.error)
    ? 'Fix or remove the highlighted screenshots to continue.' : 'Use overlapping screenshots from the same page and screen proportions. Up to 40 images / 150 MB total.';
  document.querySelectorAll<HTMLButtonElement>('.join-marker').forEach(button => { button.disabled = busy || !analysis; });
}
function setBusy(value: boolean) {
  busy = value;
  $('progress-box').hidden = !value;
  $<HTMLButtonElement>('cancel').disabled = value && !controller;
  if (value) { $<HTMLProgressElement>('progress').removeAttribute('value'); $('progress-label').textContent = 'Preparing…'; }
  redrawList();
}
function progress({ stage: phase, completed, total }: Progress) {
  const progressBar = $<HTMLProgressElement>('progress');
  const labels = { preprocess: 'Preparing screenshots', analyze: 'Matching screenshots', render: 'Building your image' };
  $('progress-label').textContent = `${labels[phase]} · ${completed} of ${total}`;
  progressBar.max = Math.max(1, total); progressBar.value = completed;
  if (completed === total) {
    progressBar.removeAttribute('value');
    $('progress-label').textContent = phase === 'analyze' ? 'Checking joins…' : phase === 'render' ? 'Encoding image…' : 'Preparing screenshots…';
  }
}
function invalidate() {
  analysis = null; baseline = []; manual = false; dirty = true; reviewed.clear();
  $('join-markers').replaceChildren(); $('review-bar').hidden = true;
  if (result) { $('preview-state').textContent = 'Previous result'; $('result-note').textContent = 'Screenshots changed. Stitch again to update this preview.'; }
  refreshControls();
}
async function confirmChange(message: string) {
  if (!manual) return true;
  const dialog = $<HTMLDialogElement>('confirm-dialog');
  $('confirm-message').textContent = message;
  dialog.returnValue = '';
  return new Promise<boolean>(resolve => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true });
    dialog.showModal();
  });
}
$('confirm-no').onclick = () => $<HTMLDialogElement>('confirm-dialog').close('no');
$('confirm-yes').onclick = () => $<HTMLDialogElement>('confirm-dialog').close('yes');
async function addFiles(files: File[], source: 'upload' | 'drop' | 'sample' = 'upload') {
  if (busy || !files.length) return;
  if (!(await confirmChange('Adding screenshots will recalculate the joins and replace your manual adjustments.'))) return;
  if (files.length + entries.length > 40 || [...entries.map(e => e.file), ...files].reduce((n, file) => n + file.size, 0) > 150 * 1024 * 1024) {
    announce('Please use up to 40 screenshots and 150 MB in total. Try a smaller batch.'); return;
  }
  invalidate(); announce(); controller = new AbortController(); setBusy(true);
  const signal = controller.signal;
  try {
    for (const [index, file] of files.entries()) {
      if (signal.aborted) break;
      const entry: Entry = { id: nextId++, file, url: URL.createObjectURL(file) };
      entries.push(entry); redrawList();
      try { entry.prepared = (await preprocess([file], { signal }))[0]; }
      catch (error) {
        if (signal.aborted) { entries = entries.filter(e => e !== entry); URL.revokeObjectURL(entry.url); break; }
        entry.error = file.type && !file.type.startsWith('image/') ? 'Not an image. Please remove this file.' : 'Could not open this image. Try a PNG or JPG version.';
      }
      progress({ stage: 'preprocess', completed: index + 1, total: files.length }); redrawList();
    }
    if (!signal.aborted && entries.length > 0) {
      trackStitch('stitch_files_added', { count: entries.length, source });
    }
    announce(signal.aborted ? 'Import canceled. Completed screenshots have been kept.' : `${entries.length} screenshots added. Check their order before stitching.`);
  } finally { controller = null; setBusy(false); }
}
input.onchange = () => { const files = Array.from(input.files || []); input.value = ''; void addFiles(files); };
$('add').onclick = $('add-more').onclick = () => input.click();
async function move(id: number, target: number) {
  if (busy || target < 0 || target >= entries.length) return;
  if (!(await confirmChange('Changing the order will replace your manual adjustments when you stitch again.'))) return;
  const from = entries.findIndex(e => e.id === id); if (from < 0) return;
  entries.splice(target, 0, entries.splice(from, 1)[0]); invalidate(); redrawList(); announce(`Screenshot moved to position ${target + 1}.`);
  list.querySelector<HTMLButtonElement>(`[data-id="${id}"] button:not(:disabled)`)?.focus();
}
function releaseUndo() { if (undo) URL.revokeObjectURL(undo.entry.url); undo = null; }
async function remove(id: number) {
  if (busy || !(await confirmChange('Removing a screenshot will replace your manual join adjustments.'))) return;
  releaseUndo(); const index = entries.findIndex(e => e.id === id); if (index < 0) return;
  undo = { entry: entries.splice(index, 1)[0], index }; invalidate(); redrawList(); announce('Screenshot removed. You can undo this change.');
}
$('undo').onclick = async () => { if (!undo || busy || !(await confirmChange('Restoring this screenshot will replace your manual join adjustments.'))) return; entries.splice(undo.index, 0, undo.entry); undo = null; invalidate(); redrawList(); announce('Screenshot restored.'); };
$('toggle-sources').onclick = () => {
  const collapsed = document.querySelector('.source-panel')!.classList.toggle('sources-collapsed');
  $('toggle-sources').setAttribute('aria-expanded', String(!collapsed));
  $('toggle-sources').textContent = collapsed ? 'Show list' : 'Hide list';
};
$('reverse').onclick = async () => { if (busy || !(await confirmChange('Reversing the order will replace your manual join adjustments.'))) return; entries.reverse(); invalidate(); redrawList(); announce('Order reversed.'); };
$('sort').onclick = async () => { if (busy || !(await confirmChange('Sorting will replace your manual join adjustments.'))) return; entries.sort((a, b) => a.file.lastModified - b.file.lastModified || a.file.name.localeCompare(b.file.name, 'en', { numeric: true })); invalidate(); redrawList(); announce('Sorted by file modification date. Check the visual order before stitching.'); };
$('clear').onclick = async () => {
  if (busy) return;
  const dialog = $<HTMLDialogElement>('confirm-dialog'); $('confirm-title').textContent = 'Clear this workspace?'; $('confirm-message').textContent = 'This removes your selected screenshots and current result from this page.'; dialog.returnValue = '';
  const clear = await new Promise<boolean>(resolve => { dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true }); dialog.showModal(); });
  $('confirm-title').textContent = 'Recalculate joins?'; if (!clear) return;
  entries.forEach(e => URL.revokeObjectURL(e.url)); entries = []; releaseUndo(); invalidate(); result = null;
  if (previewURL) URL.revokeObjectURL(previewURL); previewURL = null; image.removeAttribute('src'); download.removeAttribute('href');
  stage.hidden = true; $('empty-preview').hidden = false; $('preview-state').textContent = 'Your canvas awaits'; $('result-meta').textContent = 'Download your stitched image as PNG or JPG.'; $('result-note').textContent = ''; redrawList(); announce('Workspace cleared.');
};
list.addEventListener('dragstart', e => { const card = (e.target as Element).closest<HTMLElement>('.file-card'); if (!card || busy) return e.preventDefault(); dragging = Number(card.dataset.id); e.dataTransfer?.setData('text/plain', String(dragging)); });
list.addEventListener('dragover', e => { if (dragging !== null) e.preventDefault(); });
list.addEventListener('drop', e => { if (dragging === null) return; e.preventDefault(); const target = (e.target as Element).closest<HTMLElement>('.file-card'); if (target) void move(dragging, entries.findIndex(entry => entry.id === Number(target.dataset.id))); dragging = null; });
list.addEventListener('dragend', () => { dragging = null; });
const workspace = $('workspace');
workspace.addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); $('dropzone').classList.add('dragover'); } });
workspace.addEventListener('dragleave', e => { if (!workspace.contains(e.relatedTarget as Node)) $('dropzone').classList.remove('dragover'); });
workspace.addEventListener('drop', e => { $('dropzone').classList.remove('dragover'); if (e.dataTransfer?.files.length) { e.preventDefault(); void addFiles(Array.from(e.dataTransfer.files), 'drop'); } });
// Prevent an accidental file drop outside the workspace from navigating away.
window.addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
window.addEventListener('drop', e => { if (e.dataTransfer?.files.length) e.preventDefault(); });

function analyzeInWorker(items: PreparedImage[], signal: AbortSignal): Promise<Analysis> {
  if (typeof Worker === 'undefined') return analyze(items, { signal, onProgress: progress });
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Canceled', 'AbortError')); return; }
    const localWorker = new Worker(new URL('./analyze.worker.ts', import.meta.url), { type: 'module' }); worker = localWorker;
    const cleanup = () => { localWorker.terminate(); if (worker === localWorker) worker = null; signal.removeEventListener('abort', abort); };
    const abort = () => { cleanup(); reject(new DOMException('Canceled', 'AbortError')); };
    signal.addEventListener('abort', abort, { once: true });
    localWorker.onmessage = ({ data }) => {
      if (data.type === 'progress') progress(data.progress);
      else { cleanup(); data.type === 'result' ? resolve(data.result) : reject(new Error(data.message)); }
    };
    localWorker.onerror = () => { cleanup(); reject(new Error('Could not start image matching. Reload the page and try again.')); };
    localWorker.postMessage(items);
  });
}
function exportOptions() {
  for (const field of [widthField, sizeField]) {
    if (!field.checkValidity()) { field.reportValidity(); throw new Error('Check the export settings below.'); }
  }
  return { format: format.value as 'png' | 'jpeg', width: widthField.value ? Number(widthField.value) : undefined,
    maxBytes: sizeField.value ? Number(sizeField.value) * 1024 * 1024 : 0, quality: Number(quality.value) / 100 };
}
function showResult(output: Result) {
  const url = URL.createObjectURL(output.blob); const old = previewURL; previewURL = url;
  result = output; dirty = false; image.src = url; download.href = url;
  if (old) URL.revokeObjectURL(old);
  const png = output.blob.type === 'image/png'; download.download = `scrollshot.${png ? 'png' : 'jpg'}`; download.textContent = `Download ${png ? 'PNG' : 'JPG'} ↓`;
  stage.hidden = false; $('empty-preview').hidden = true; $('preview-state').textContent = 'Made on your device';
  $('result-meta').textContent = `${output.width.toLocaleString()} × ${output.height.toLocaleString()} px · ${png ? 'PNG' : 'JPG'} · ${mb(output.blob.size)}`;
  $('result-note').textContent = [output.scaled ? `Reduced from ${output.requestedWidth}px to ${output.width}px wide to fit export or browser limits.` : '', output.limitExceeded ? 'The result exceeds your target size. You can download it or adjust export options.' : ''].filter(Boolean).join(' ');
  applyZoom(); drawMarkers(); refreshControls();
}
async function stitchImages() {
  if (busy || entries.length < 2 || entries.some(e => e.error || !e.prepared)) return;
  if (!(await confirmChange('Re-stitching will reset all joins to the automatic result.'))) return;
  let options; try { options = exportOptions(); } catch (error) { announce(friendlyError(error)); return; }
  announce(); controller = new AbortController(); const signal = controller.signal; setBusy(true);
  try {
    const next = await analyzeInWorker(entries.map(e => e.prepared!), signal);
    const output = await render(next, { ...options, signal, onProgress: progress });
    if (signal.aborted || disposed) return;
    analysis = next; baseline = next.items.map(item => ({ ...item.offs })); manual = false; reviewed.clear();
    showResult(output);
    trackStitch('stitch_completed', { count: entries.length, width: output.width, height: output.height, format: output.blob.type === 'image/png' ? 'png' : 'jpg' });
    announce('Your long screenshot is ready. Check the joins before downloading.');
  } catch (error) { announce(signal.aborted ? 'Stitching canceled. Your screenshots and previous result are still available.' : friendlyError(error)); }
  finally { controller = null; setBusy(false); }
}
$('stitch').onclick = stitchImages;
$('cancel').onclick = () => { controller?.abort(); $('progress-label').textContent = 'Canceling…'; $<HTMLButtonElement>('cancel').disabled = true; };
$('export').onclick = async () => {
  if (busy || !analysis) return;
  let options; try { options = exportOptions(); } catch (error) { announce(friendlyError(error)); return; }
  controller = new AbortController(); const signal = controller.signal; setBusy(true); announce();
  try { const output = await render(analysis, { ...options, signal, onProgress: progress }); if (!signal.aborted && !disposed) { showResult(output); announce('Export updated. Your image is ready to download.'); } }
  catch (error) { announce(signal.aborted ? 'Export canceled. Change the settings or try again.' : friendlyError(error)); }
  finally { controller = null; setBusy(false); }
};
for (const field of [format, widthField, sizeField, quality]) field.addEventListener('input', () => {
  $('quality-field').hidden = format.value !== 'jpeg'; $('quality-value').textContent = `${quality.value}%`;
  if (analysis) { dirty = true; $('result-note').textContent = 'Export settings changed. Select Update Export to prepare your download.'; refreshControls(); }
});
function shareFile() { return result ? new File([result.blob], download.download, { type: result.blob.type }) : null; }
function canShare() { const file = shareFile(); try { return !!file && !!navigator.canShare?.({ files: [file] }); } catch { return false; } }
download.addEventListener('click', () => {
  if (!result) return;
  trackStitch('stitch_export_success', {
    method: 'download',
    count: entries.length,
    width: result.width,
    height: result.height,
    format: result.blob.type === 'image/png' ? 'png' : 'jpg',
  });
});
$('share').onclick = async () => { const file = shareFile(); if (!file || !canShare()) return; try { await navigator.share({ files: [file], title: 'My long screenshot' }); if (result) trackStitch('stitch_export_success', { method: 'share', count: entries.length, width: result.width, height: result.height, format: result.blob.type === 'image/png' ? 'png' : 'jpg' }); } catch (error) { if (!(error instanceof DOMException && error.name === 'AbortError')) announce('Sharing is unavailable. Use Download to save your image.'); } };
function applyZoom() { if (!result) return; const fitted = Math.max(200, viewport.clientWidth - (innerWidth <= 680 ? 40 : 60)); stage.style.width = `${zoom === null ? Math.min(fitted, result.width) : result.width * zoom}px`; }
$('fit').onclick = () => { zoom = null; applyZoom(); };
$('actual').onclick = () => { zoom = 1; applyZoom(); };
$('zoom-in').onclick = () => { if (!result) return; zoom = Math.min(3, (zoom ?? stage.clientWidth / result.width) * 1.25); applyZoom(); };
$('zoom-out').onclick = () => { if (!result) return; zoom = Math.max(.05, (zoom ?? stage.clientWidth / result.width) / 1.25); applyZoom(); };
const observer = new ResizeObserver(applyZoom); observer.observe(viewport);
function drawMarkers() {
  $('join-markers').replaceChildren(); if (!analysis || !result) return;
  const layout = createLayout(analysis, result.width);
  for (let i = 1; i < analysis.items.length; i++) {
    const marker = document.createElement('button'); marker.className = `join-marker${needsReview(i) ? ' needs-review' : ''}`; marker.style.top = `${layout.rows[i].y / layout.height * 100}%`;
    const badge = document.createElement('span'); badge.textContent = `Join ${i}${needsReview(i) ? ' · Review' : ' · Edit'}`; marker.append(badge);
    marker.setAttribute('aria-label', `Edit join ${i} between screenshots ${i} and ${i + 1}`); marker.onclick = () => openJoin(i); $('join-markers').append(marker);
  }
  const count = analysis.items.slice(1).filter((_, i) => needsReview(i + 1)).length;
  $('review-bar').hidden = analysis.items.length < 2;
  $('review-summary').textContent = count ? `${count} ${count === 1 ? 'join needs' : 'joins need'} a closer look.` : 'Preview ready. Select any join to fine-tune it.';
  $('review').textContent = count ? 'Review joins →' : 'Edit joins →';
}
$('review').onclick = () => { if (!analysis) return; const i = analysis.items.findIndex((_, i) => i > 0 && needsReview(i)); openJoin(i < 1 ? 1 : i); };
function cloneAnalysis(value: Analysis): Analysis { return { ...value, items: value.items.map(item => ({ ...item, offs: { ...item.offs } })) }; }
function openJoin(index: number) {
  if (!analysis || busy) return;
  editing = cloneAnalysis(analysis); editedJoins = new Set(); selectedJoin = index; joinDialog.showModal(); loadJoin();
}
function displayScale(index: number) { return (analysis?.items[index].w || 720) / 720; }
function loadJoin() {
  if (!editing) return;
  const item = editing.items[selectedJoin], upper = editing.items[selectedJoin - 1];
  $('join-title').textContent = `Join ${selectedJoin} of ${editing.items.length - 1}`;
  $('join-status').textContent = item.noOverlap ? 'No overlap found. These images were joined directly. Check for missing content.' : item.lowConfidence ? 'This match needs a closer look. Adjust until the text and edges line up.' : 'Check the connection between these screenshots. Adjust only if needed.';
  const range = $<HTMLInputElement>('overlap'); range.max = String(Math.max(0, upper.thumb.height - 1)); range.value = String(item.offs.overlap || 0); range.step = String(1 / displayScale(selectedJoin));
  $('overlap-value').textContent = `${Math.round((item.offs.overlap || 0) * displayScale(selectedJoin))} px`;
  document.querySelectorAll<HTMLInputElement>('input[name=direction]').forEach(radio => { radio.checked = radio.value === (item.offs.dir || 'over'); });
  $<HTMLInputElement>('seam-shift').value = String(Math.round((item.offs.seamShift || 0) * displayScale(selectedJoin)));
  $<HTMLInputElement>('top-trim').value = String(Math.round((item.offs.cutTop ?? item.offs.topChrome ?? 0) * displayScale(selectedJoin)));
  $<HTMLInputElement>('bottom-trim').value = String(Math.round((upper.offs.cutBottom || 0) * displayScale(selectedJoin - 1)));
  $<HTMLInputElement>('top-trim').max = String(item.h - 1); $<HTMLInputElement>('bottom-trim').max = String(upper.h - 1);
  $<HTMLInputElement>('seam-shift').min = String(-item.h); $<HTMLInputElement>('seam-shift').max = String(item.h);
  $<HTMLButtonElement>('previous-join').disabled = selectedJoin === 1; $<HTMLButtonElement>('next-join').disabled = selectedJoin === editing.items.length - 1;
  $('join-error').textContent = ''; void paintJoin();
}
async function loadImage(file: Blob) {
  const url = URL.createObjectURL(file); const img = new Image();
  try { img.src = url; await img.decode(); return img; } finally { URL.revokeObjectURL(url); }
}
async function paintJoin() {
  if (!editing) return;
  const revision = ++previewRevision; const snapshot = cloneAnalysis(editing);
  const layout = createLayout(snapshot, 720); const center = layout.rows[selectedJoin].y, top = center - 150;
  const canvas = $<HTMLCanvasElement>('join-canvas'); const ctx = canvas.getContext('2d')!;
  try {
    const rows = await Promise.all(layout.rows.map(async (row, index) => row.y + row.drawH > top && row.y < top + 300 ? { row, item: snapshot.items[index], image: await loadImage(snapshot.items[index].file) } : null));
    if (revision !== previewRevision || !editing) return;
    ctx.fillStyle = '#101610'; ctx.fillRect(0, 0, 720, 300);
    for (const data of rows) { if (!data) continue; const { row, item, image: original } = data; const ratio = item.h / Math.max(2, Math.round(item.h * 720 / item.w)); ctx.drawImage(original, 0, row.srcY * ratio, item.w, row.srcH * ratio, 0, row.y - top, 720, row.drawH); }
  } catch { if (revision === previewRevision) $('join-error').textContent = 'Could not display this join. Close the editor and try again.'; }
}
let previewTimer: ReturnType<typeof setTimeout>;
function editChanged() { editedJoins.add(selectedJoin); clearTimeout(previewTimer); previewTimer = setTimeout(() => void paintJoin(), 60); }
$<HTMLInputElement>('overlap').oninput = () => { if (!editing) return; editing.items[selectedJoin].offs.overlap = Number($<HTMLInputElement>('overlap').value); $('overlap-value').textContent = `${Math.round(Number($<HTMLInputElement>('overlap').value) * displayScale(selectedJoin))} px`; editChanged(); };
for (const [id, direction] of [['nudge-up', -1], ['nudge-down', 1]] as const) $(id).onclick = () => { const slider = $<HTMLInputElement>('overlap'); slider.value = String(Math.max(0, Math.min(Number(slider.max), Number(slider.value) + direction / displayScale(selectedJoin)))); slider.dispatchEvent(new Event('input')); };
document.querySelectorAll<HTMLInputElement>('input[name=direction]').forEach(radio => { radio.onchange = () => { if (!editing) return; editing.items[selectedJoin].offs.dir = radio.value as 'over' | 'under'; editChanged(); }; });
for (const [id, key, previous] of [['seam-shift', 'seamShift', false], ['top-trim', 'cutTop', false], ['bottom-trim', 'cutBottom', true]] as const) {
  $<HTMLInputElement>(id).oninput = () => { const field = $<HTMLInputElement>(id); if (!editing || field.value === '' || !field.checkValidity()) { field.setAttribute('aria-invalid', 'true'); return; } field.removeAttribute('aria-invalid'); const index = selectedJoin - (previous ? 1 : 0); editing.items[index].offs[key] = Number(field.value) / displayScale(index); editChanged(); };
}
$('reset-join').onclick = () => { if (!editing) return; const nextJoinTrim = editing.items[selectedJoin].offs.cutBottom; editing.items[selectedJoin].offs = { ...baseline[selectedJoin], cutBottom: nextJoinTrim }; editing.items[selectedJoin - 1].offs.cutBottom = baseline[selectedJoin - 1].cutBottom; editedJoins.add(selectedJoin); loadJoin(); };
function validJoinInputs() { for (const id of ['seam-shift', 'top-trim', 'bottom-trim']) { const field = $<HTMLInputElement>(id); if (field.value === '' || !field.checkValidity()) { field.reportValidity(); $('join-error').textContent = 'Enter valid pixel values before continuing.'; return false; } } return true; }
$('previous-join').onclick = () => { if (validJoinInputs()) { editedJoins.add(selectedJoin); selectedJoin--; loadJoin(); } };
$('next-join').onclick = () => { if (validJoinInputs()) { editedJoins.add(selectedJoin); selectedJoin++; loadJoin(); } };
$('close-join').onclick = () => joinDialog.close();
joinDialog.addEventListener('close', () => { editing = null; previewRevision++; clearTimeout(previewTimer); });
$('done-join').onclick = async () => {
  if (!editing || busy || !validJoinInputs()) return;
  const next = editing; const touched = new Set([...editedJoins, selectedJoin]); joinDialog.close();
  let options; try { options = exportOptions(); } catch (error) { announce(friendlyError(error)); return; }
  controller = new AbortController(); const signal = controller.signal; setBusy(true); announce();
  try {
    const output = await render(next, { ...options, signal, onProgress: progress }); if (signal.aborted || disposed) return;
    analysis = next; manual = true; touched.forEach(i => reviewed.add(i)); showResult(output); announce('Join adjustments applied. Your updated image is ready.');
  } catch (error) { announce(signal.aborted ? 'Update canceled. Your previous result has been kept.' : friendlyError(error)); }
  finally { controller = null; setBusy(false); }
};
function samplePage() {
    const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 2400; const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f4f0e6'; ctx.fillRect(0, 0, 720, 2400);
    ctx.fillStyle = '#264d3b'; ctx.fillRect(35, 30, 650, 260); ctx.fillStyle = '#e1e9c8'; ctx.font = '16px sans-serif'; ctx.fillText('FIELD NOTES / VOL. 08', 65, 76); ctx.font = 'bold 44px Georgia'; ctx.fillText('A slower kind', 65, 145); ctx.fillText('of weekend.', 65, 198);
    const titles = ['Find a little green', 'Take the scenic route', 'Stop for something good', 'Leave room to wander', 'Bring the day home', 'Keep the small moments', 'Make space for more'];
    titles.forEach((title, i) => { const y = 345 + i * 285; ctx.fillStyle = '#668168'; ctx.font = '13px sans-serif'; ctx.fillText(`0${i + 1} / WEEKEND NOTES`, 45, y); ctx.fillStyle = '#243f33'; ctx.font = 'bold 28px Georgia'; ctx.fillText(title, 45, y + 43); ctx.font = '18px sans-serif'; const lines = ['Some of the best days begin without a plan.', `Note ${i + 1}: a new corner, a quiet path, a different view.`, 'Take your time. There is a little more to see.', 'Save the moments you want to come back to.']; lines.forEach((line, row) => ctx.fillText(line, 45, y + 84 + row * 29)); ctx.fillStyle = ['#9eb098','#c69a79','#91a8ad'][i % 3]; ctx.fillRect(45, y + 213, 630 - i * 39, 22); });
    return canvas;
}

function sampleShot(canvas: HTMLCanvasElement, index: number) {
  const shot = document.createElement('canvas');
  shot.width = 720;
  shot.height = 1100;
  const c = shot.getContext('2d')!;
  c.fillStyle = '#f4f0e6';
  c.fillRect(0, 0, 720, 1100);
  c.drawImage(canvas, 0, index * 600, 720, 992, 0, 64, 720, 992);
  c.fillStyle = '#203a2e';
  c.fillRect(0, 0, 720, 64);
  c.fillRect(0, 1056, 720, 44);
  c.fillStyle = '#f4f0e6';
  c.font = '20px sans-serif';
  c.fillText('‹    Weekend Journal', 28, 41);
  c.font = '13px sans-serif';
  c.fillText('FIELD NOTES                                      SAVE FOR LATER', 30, 1083);

  return shot;
}

function drawSamples() {
  const page = samplePage();
  const result = $<HTMLCanvasElement>('sample-result').getContext('2d')!;
  result.drawImage(page, 0, 0, 720, 2192, 0, 26, 288, 877);
  for (let index = 0; index < 3; index++) {
    const shot = sampleShot(page, index);
    $<HTMLCanvasElement>(`sample-${index + 1}`).getContext('2d')!.drawImage(shot, 0, 0, 288, 440);
    if (index === 0) result.drawImage(shot, 0, 0, 720, 64, 0, 0, 288, 26);
    if (index === 2) result.drawImage(shot, 0, 1056, 720, 44, 0, 903, 288, 17);
  }
}
drawSamples();

$('try-sample').onclick = () => {
  workspace.scrollIntoView({ block: 'start' });
  $('example').click();
};

$('example').onclick = async () => {
  if (busy) return;
  if (entries.length) { announce('Clear your current screenshots before trying the example.'); return; }
  setBusy(true);
  try {
    const canvas = samplePage();
    const files: File[] = [];
    for (let i = 0; i < 3; i++) {
      const shot = sampleShot(canvas, i);
      const blob = await new Promise<Blob>((resolve, reject) =>
        shot.toBlob(b => b ? resolve(b) : reject(new Error('Could not create the example.')), 'image/png'));
      files.push(new File([blob], `weekend-${i + 1}.png`, { type: 'image/png', lastModified: i + 1 }));
    }
    setBusy(false);
    await addFiles(files, 'sample');
    if (entries.length === 3 && entries.every(entry => entry.prepared)) {
      announce('Three example screenshots added. Select Stitch Screenshots to try it.');
      $('stitch').focus({ preventScroll: true });
    }
  } catch (error) { announce(friendlyError(error)); setBusy(false); }
};
window.addEventListener('pagehide', (event) => {
  controller?.abort(); worker?.terminate();
  if (event.persisted) return;
  disposed = true; observer.disconnect(); clearTimeout(previewTimer);
  entries.forEach(e => URL.revokeObjectURL(e.url)); releaseUndo(); if (previewURL) URL.revokeObjectURL(previewURL);
  entries = []; analysis = editing = null; result = null;
});
redrawList();

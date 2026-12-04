import Core from './core.mjs';
import { checkAbort } from './shared.mjs';
const MAX_UI_BAND = 0.30;
const CHROME_ROW_DIFF = 6;

function nameNum(name) {
  const base = name.replace(/\.[^.]+$/, '');
  const nums = base.match(/\d+/g);
  if (!nums) return null;
  const best = nums.reduce((a, b) => (b.length > a.length ? b : a));
  return { v: Number(best), len: best.length };
}

export function sortFiles(files) {
  return Array.from(files).sort((x, y) => {
    const time = (x.lastModified || 0) - (y.lastModified || 0);
    if (time) return time;
    const nx = nameNum(x.name || ''), ny = nameNum(y.name || '');
    if (nx && ny && nx.v !== ny.v) return nx.v - ny.v;
    return (x.name || '').localeCompare(y.name || '', 'zh-CN', { numeric: true });
  });
}

export function validatePrepared(items) {
  if (!Array.isArray(items) || !items.length) throw new TypeError('At least one image is required');
  const first = items[0].gray;
  for (const item of items) {
    const g = item.gray;
    if (!g || !Number.isInteger(g.width) || !Number.isInteger(g.height) || g.width < 1 || g.height < 1 ||
        !(g.data instanceof Uint8Array) || g.data.length !== g.width * g.height ||
        !Number.isFinite(item.w) || item.w <= 0 || !Number.isFinite(item.h) || item.h <= 0 ||
        !Number.isFinite(item.thumb?.height) || item.thumb.height <= 0) {
      throw new TypeError('Invalid prepared image');
    }
    if (g.width !== first.width || g.height !== first.height) {
      throw new RangeError('Screenshots must have the same normalized dimensions');
    }
  }
}

function detectOverlap(a, b, recent) {
  // 轨迹先验也在同一坐标系里，先换算到检测坐标系
  const sc = a.gray.height / a.thumb.height;
  const prior = (recent || []).map(v => v * sc);
  const r = Core.detectOverlap(a.gray, b.gray, {}, { recent: prior });
  const ov = r.ok ? Math.round(r.overlap / sc) : 0;
  return { ov, bestDiff: r.ok ? r.score : (r.score || Infinity), detail: r };
}

/**
 * 检测底部固定 UI 高度（缩略图行）。
 *
 * 底栏是固定 chrome：滚动时不动，相邻两帧在底栏区**零位移**重合。
 * 判据：同一行 y 的灰度差 < 6，从图底往上走到第一行不匹配为止。
 *
 * 旧实现逐行在 B 里搜最佳位移，有两个坑：
 *  1) `by += 2` 从偶数起步，永远测不到奇数行 → 235 行真值只测出 203 行；
 *  2) 半透明毛玻璃让"最佳匹配"漂移，位移容差又宽，边界不稳。
 * 零位移判据没有这两个问题：真机 5 帧实测全部 235±1。
 *
 * 检测不到固定底栏时必须返回 0，不能退回一个凭空的「经验下限」：
 * QQ 空间/微博这类信息流的底部是广告条 + 「说点什么吧」输入框，
 * 两者都随内容滚动，从底部往上第一行就对不上。此时凭空裁掉 13%
 * 是无依据的猜测 —— 早先靠 layout 的 over 分支恰好覆盖才没露馅，
 * 但用户手动切到「上盖下」就会吃掉一截内容。
 */
function detectOcclusion(a, b) {
  // 直接吃加载时缓存的灰度（Uint8Array），不再每次 getImageData
  const A = a.gray.data, B = b.gray.data;
  const W = a.gray.width, BH = b.gray.height, H = a.gray.height;
  if (W !== b.gray.width || H !== BH) return 0;
  const maxBand = Math.round(H * MAX_UI_BAND);
  const STEP = 4;
  let top = H;
  for (let k = 0; k < maxBand; k++) {
    // 按图底对齐：A 的第 H-1-k 行对 B 的第 BH-1-k 行
    const ya = H - 1 - k, yb = BH - 1 - k;
    let d = 0, n = 0;
    for (let x = 0; x < W; x += STEP) {
      d += Math.abs(A[ya * W + x] - B[yb * W + x]);
      n++;
    }
    if (n && d / n < CHROME_ROW_DIFF) top = ya;
    else break;
  }
  // cutBottom 的对外单位是「预览缩略图行」（PREVIEW_W 宽度下的行），
  // 而这里的 H 是检测图（DETECT_W）的高度，必须换算回去。
  const rows = Math.max(0, H - top);
  return Math.max(0, Math.round(rows * a.thumb.height / H));
}

export async function analyze(prepared, options = {}) {
  validatePrepared(prepared);
  const items = prepared.map(it => ({ ...it, offs: { ...it.offs } }));
  const force = true;
  let sessionProfile = null;
  checkAbort(options.signal);
  items.forEach(it => {
    if (!it.offs) it.offs = { overlap: 0, cutBottom: 0, cutTop: null, dir: 'over', seamShift: 0 };
    if (it.offs.dir === undefined) it.offs.dir = 'over';
  });
  if (items.length) items[0].offs.overlap = 0;
  // 强制重测 = 回到算法值：先把所有手动标记清掉，再整体重算
  if (force) items.forEach(it => { it.authored = false; });

  const recent = [];
  for (let i = 1; i < items.length; i++) {
    checkAbort(options.signal);
    const prev = items[i - 1], cur = items[i];
    if (force || !cur.authored) {
      const r = detectOverlap(prev, cur, recent);
      cur.offs.overlap = r.ov;
      cur.score = r.bestDiff;
      cur.valid = r.ov > 0;
      cur.detail = r.detail;
      cur.lowConfidence = !!(r.detail && r.detail.lowConfidence);
      cur.offs.dir = 'over';
    } else {
      cur.valid = cur.offs.overlap > 0;
    }
    if (cur.valid && cur.offs.overlap > 0 && cur.offs.overlap < cur.thumb.height * 0.8) {
      recent.push(cur.offs.overlap);
      if (recent.length > 5) recent.shift();
    }
    options.onProgress?.({ stage: 'analyze', completed: i, total: items.length - 1 });
    await new Promise(res => setTimeout(res, 0));
    checkAbort(options.signal);
  }

  // 底栏：每张都测（中间图要裁、最后一张保留，是否裁由 layout 决定）
  for (let i = 0; i < items.length; i++) {
    const ref = i > 0 ? items[i - 1] : items[i + 1];
    items[i].offs.cutBottom = ref ? detectOcclusion(items[i], ref) : 0;
  }

  // 会话级结构分类 + 接缝复核。
  // 一组截图来自同一个 App 的同一个页面，顶带（状态栏+header）和底带
  // （输入框 dock/操作栏）是会话常量；逐对检测只负责给重叠量。
  // 分类结果同时用于接缝复核（只比内容区里真正能对上的行）。
  sessionProfile = null;
  if (items.length >= 2) {
    const grays = items.map(it => it.gray);
    const detH = grays[0].height;
    const rawDet = items.slice(1).map(it => it.offs.overlap * detH / it.thumb.height);
    const profile = Core.chromeProfile(grays, rawDet, {});
    const refined = Core.refineSeams(grays, rawDet, profile, {});
    sessionProfile = profile;
    for (let i = 1; i < items.length; i++) {
      const cur = items[i];
      const rec = refined.seams[i - 1];
      if (!cur.authored && rec) {
        const ovThumb = Math.max(0, Math.round(refined.overlaps[i - 1] * cur.thumb.height / detH));
        cur.offs.overlap = ovThumb;
        cur.valid = ovThumb > 0;
        cur.noOverlap = !!rec.noOverlap;
        cur.verify = rec;
        // 复核通过（接缝处纹理对得上）或明确判定无重叠 → 不再标黄
        if (rec.noOverlap) cur.lowConfidence = false;
        else if (rec.sharp || (rec.med != null && isFinite(rec.med) && rec.med <= Core.DEFAULTS.seamSnapGate)) {
          cur.lowConfidence = false;
        }
      }
    }
    // 顶带 / 底带统一用会话分类（手动 cutTop 优先）
    items.forEach(it => {
      it.offs.topChrome = Math.round(profile.topRatio * it.thumb.height);
      const er = Core.entryRow(it.gray, profile.topRows, {});
      if (er != null) it.offs.entryTop = Math.round(er * it.thumb.height / detH);
      if (profile.bottomRows > 0) {
        it.offs.cutBottom = Math.round(profile.bottomRatio * it.thumb.height);
      }
    });
  }

  // 存一份算法快照，供「恢复算法值」用。
  // 手动改过的接缝不覆盖快照，否则快照会被污染成「改后的值」。
  items.forEach(it => {
    if (it.authored && it.algo) {
      // 只刷新始终由算法决定的底栏高度，overlap/dir 保留原始快照
      it.algo.cutBottom = it.offs.cutBottom;
      return;
    }
    it.algo = {
      overlap: it.offs.overlap, cutBottom: it.offs.cutBottom,
      dir: it.offs.dir, seamShift: it.offs.seamShift || 0,
    };
  });
  checkAbort(options.signal);
  return { items, profile: sessionProfile };
}


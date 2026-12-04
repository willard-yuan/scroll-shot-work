// Generated from ../../core.js by scripts/sync-stitch-core.js. MIT license.
const Core = (() => {
  'use strict';

  var DEFAULTS = {
    contentTopRatio: 0.15,   // 忽略顶部 15%（状态栏），long-shot-rs 经验
    contentBottomRatio: 0.85,// 忽略底部 15%（底栏区）
    coarseStep: 4,           // 纵向粗搜步长
    sampleRow: 4,            // 块内采样：每 4 行
    sampleCol: 8,            // 每 8 列
    goodDiff: 12,            // 平均灰度差阈值（越小越好）
    acceptDiff: 20,          // 放弃阈值
    trendRise: 3,            // 连续 2 次上升超过此值则停
    blockDiff: 14,
    minConsensus: 85,
    leadMin: 2.0,
    gridCols: 21,
    gridRows: 9,
    maxOverlapRatio: 0.80,
    trajWindow: 5,
    trajStable: 8,
    trajRadius: 48,
    maxCandidates: 8,
    candidateGapRatio: 0.02, // 候选去重：重叠量相差 < 2% 图高视为同一候选
    scanMinOverlapRatio: 0.03,// 全区间扫描：最小重叠占图高比例
    scanMaxOverlapRatio: 0.90,// 最大重叠占图高比例
    scanStep: 4,              // 粗搜步长
    scanRefineRadius: 6,      // 精搜半径
    scanMinRowsRatio: 0.06,   // 比较窗口最少占内容区高度的比例（窗口太短会被白区骗）

    // 两级扫描：窄窗口（安全）失败后，用宽窗口重试。
    // 宽窗口能把可检测的最小重叠从 ~35% 图高降到 ~13%，但单独使用会引入
    // 静默假阳性（低纹理/重复内容），所以必须「先窄后宽」且宽窗口用 median 兜底。
    retryWide: true,
    retryTopRatio: 0.06,      // 宽窗口上边界（页头一般只占 10~13%）
    retryBottomRatio: 1.0,    // 宽窗口下边界（不假设存在固定底栏）
    retryMedianGate: 6,       // 宽窗口结果的中位数门槛（实测真匹配 1.2~7.4，错误匹配 >24）

    // 候选排序：把截尾均值 score 和中位数 median 混起来排。
    // score 会被重叠区里的视频帧/轮播/广告变化拉高（30% 块变了，裁 10% 极值根本挡不住），
    // median 由稳定的多数块决定，才是「这块到底对不对得上」的稳健信号。
    // 权重 0.6/0.4：score 仍是主判据，median 只用来把「大部分对得上但被少数块拉高」的
    // 候选往前挪，不会把分数明显更差但 median 略低的候选抬上来。
    rankMedianWeight: 0.4,

    // 第三级：块级 ZNCC（零均值归一化互相关）。
    // 前两级用的是灰度 L1 差，对亮度/对比度整体漂移敏感 —— 两张图如果来自
    // 不同亮度（深色模式 vs 浅色、HDR 截图、不同机型），同一处内容的灰度值
    // 整体不同，L1 会给出很大的差，而它们的「形状」完全一致。
    // ZNCC 对每块先减均值再除以标准差，天然免疫线性亮度变换（实测 ±35% 漂移下 4/4，
    // 而 L1 在相邻图不同倍率时掉到 3/4）。
    // 只有前两级都没把握时才走这里，所以正常路径零开销。
    retryZncc: true,
    znccAccept: 55,           // 块成本上限（(1-z)*85，0=完全一致）
    znccMedianGate: 40,       // 中位数门槛
    znccMinVar: 4,            // 块方差低于此值视为平坦块，不参与 ZNCC

    // 自动 chrome 探测：固定顶栏/底栏在滚动时不动，相邻两帧在那一带零位移重合。
    // 把它测出来，检测窗口就能贴着真实内容区走，而不是用 0.15/0.85 这种
    // 「按机型猜」的固定比例。实测 8 张文章页截图：固定用 0.15/0.85 只对 3/7，
    // 用实测 chrome 驱动窗口 7/7 一次命中（全部 stage1）。
    // 测不到（两侧都是 0）时退回原来的固定比例，不影响纯信息流截图。
    autoChrome: true,
    chromeRowDiff: 6,         // 零位移比对的逐行平均灰度差阈值
    chromeMaxRatio: 0.30,     // 单侧 chrome 最多占图高比例
    chromeMinContentRatio: 0.45, // 探测出的内容区至少要有这么高，否则不可信

    // 会话级 chrome 分类（v15）。
    //
    // 逐对探测的 chrome 会被动态元素（时间数字、转圈 icon、动画）打断，
    // 同一组里忽高忽低（实测微信文章一组 72~152 行）。而一组截图来自同一个
    // App 的同一个页面，顶部/底部固定带是**会话级常量**。于是改成跨所有相邻对
    // 做行级投票：
    //   静态行 = 该行在多数相邻对里「零位移匹配」或「平坦」。
    // 从边缘往里走，遇到连续 gap 行不满足投票比就停。
    // 实测 8 组：顶部带全部落在真实 header 下沿 ±4 行内。
    //
    // 底栏额外加「边缘重合」判据：毛玻璃/半透明 dock 的背景随内容滚动而变，
    // 零位移灰度差永远 > 6（IT之家实测只有最底部 6 行通过），但 dock 里的
    // 图标和文字边缘位置固定，水平梯度在多数帧里重合。两个判据取较大者。
    chromeVoteRatio: 0.6,     // 一行被判定为静态，需要多少比例的相邻对同意
    chromeGapRows: 4,         // 静态带内允许的连续「非静态」行数（容动画/时间）
    chromePadRatio: 0.006,    // 分类带顶部额外留白（宁可多跳几行，由 A 补上）
    chromeEdgeThr: 25,        // 水平梯度强度阈值（边缘重合判据）
    chromeEdgeRatio: 0.06,    // 边缘重合率阈值
    chromeEdgeRun: 8,         // 边缘带最少连续行数
    chromeEdgeSimplify: 0.20, // 边缘判据只在距图底这么高的范围内找 dock
    chromeHeaderFactor: 1.05, // 顶部带 > 状态栏基线×该系数 → 判定含 header
    chromeStatusBase: 0.11,   // iPhone 状态栏高度经验基线（占图高）

    // 悬浮 UI 的「边缘 Jaccard」判据（v15.1，ChatGPT 液态玻璃实测驱动）。
    //
    // 液态玻璃的输入胶囊和「回到底部」按钮都**悬浮在内容之上**，
    // 而且胶囊下面还有内容——底边往上数固定行数永远测不到它们：
    // ChatGPT 实测只测到胶囊里的文字 82 行，真实浮层顶在 160 行。
    // 但固定 UI 的图标/文字边缘位置不变：把每行强边集合做 Jaccard
    //（重合边/并集边），小图标即使只占整行 3%，J 仍可达 0.4~0.9；
    // 滚动内容在同一行的强边位置不同，J 接近 0。
    // 取底部区域里最高的一段固定边带（+ 圆角/胶囊留白），就是整个底浮层的顶。
    chromeJacThr: 25,         // 强边阈值（水平梯度）
    chromeJacMin: 0.30,       // 一行的边缘 Jaccard 达到该值才算固定 UI
    chromeJacMinEdges: 8,     // 并集强边太少（<8 列）时不算，J 无统计意义
    chromeJacRun: 3,          // 连续多少行才算一段固定 UI
    chromeJacGap: 1,          // 段内允许的断行
    chromeJacMarginRatio: 0.025, // 固定边带上方额外留白（覆盖圆角/阴影）
    chromeJacZone: 0.25,      // 只在距边缘这么高的范围内找浮层

    // 接缝复核与吸附（v15）。
    //
    // 全区间扫描在深色长文里会被大片留白骗到：微信文章实测有一条接缝
    // 扫出 414（缩略图行），但接缝处正是两段文字的边界，真实重叠更小/根本
    // 不重叠，按 414 拼接会吃掉正文。因此检测出重叠后，还要在**接缝处**
    // 用「有纹理的行」复核一次：
    //   - 比较区间只能是 [顶带下沿, min(ov-底带, ...)]：A 的底带以上才有内容；
    //   - 两边都平坦的行弃权（纯黑留白对不上不说明问题）；
    //   - 在 ±半径内找使「逐行差中位数」最小的重叠量（亚像素错位会放大差值，
    //     所以只认极小值的位置，不认绝对值）；
    //   - 最优中位数仍高于门槛 → 判定两张图内容上并不重叠，直接首尾相接。
    // 实测 8 组 44 张：正确接缝最优中位数 0.0~9.8，两条不重叠的接缝 22~27，
    // 3 倍间隔；吸附把微信聊天那条 618 修正到 413（真实值约 412.5）。
    seamVerify: true,
    seamBandRows: 100,        // 接缝复核窗口行数
    seamMinRows: 4,           // 有纹理行少于该数 → 证据不足，保留原值
    seamSearchRadius: 24,     // 吸附搜索半径（行）
    seamSnapGate: 16,         // 最优中位数高于此值 → 判定无内容重叠
    // 部分网页滚动位置是亚像素的，同一处文字在两张截图里差半行，
    // 密集文本的行差中位数会到 15~21（ChatGPT 实测 pair3/pair5）。
    // 这种接缝在整数行上仍有一个**很深的极小值**（邻域中位数 50~80），
    // 而真正不重叠的接缝是平的（邻域 28~34，最优 22~28）。
    // 所以除了绝对门槛，再加一条「锐度」判据：最优 <= 邻域中位数 × 该比例。
    seamSharpRatio: 0.6,

    // 平坦块不算证据：深色主题/纯色背景里大片像素完全相同，
    // 任意两个重叠量在那一片上灰度差都是 0，会造出 median=0、score≈3 的
    // 「完美匹配」假峰。实测 8 张深色文章页截图，非相邻对里有 38 个这样的
    // 静默假阳性（全部是 ov=122 这类整块纯黑区的错位）。
    // 块方差低于此值的块不参与打分与 consensus —— 它既不能证明对得上，
    // 也不能证明对不上，只能弃权。
    flatMinVar: 6,
    minScoredBlocks: 6         // 有效块少于这个数就无法判断，直接判不匹配
  };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  /** RGBA -> 灰度（Uint8Array，长度 = width*height） */
  function toGray(rgba, width, height) {
    var out = new Uint8Array(width * height);
    for (var i = 0, p = 0; i < out.length; i++, p += 4) {
      out[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
    }
    return out;
  }

  /** 两块对齐区域的平均灰度差（采样），越小越好 */
  function regionDiff(a, b, W, ax, ay, bx, by, w, h, o) {
    if (w <= 0 || h <= 0) return Infinity;
    var sum = 0, n = 0;
    var rs = o.sampleRow, cs = o.sampleCol;
    for (var y = 0; y < h; y += rs) {
      var ai = (ay + y) * W + ax;
      var bi = (by + y) * W + bx;
      for (var x = 0; x < w; x += cs) {
        sum += Math.abs(a[ai + x] - b[bi + x]);
        n++;
      }
    }
    return n ? sum / n : Infinity;
  }

  /** 分块灰度 + 梯度评分；score 为截尾均值，consensus 为匹配块百分比 */
  function scoreRegion(a, b, W, aTop, bTop, h, o) {
    if (h < 2) return { score: Infinity, consensus: 0, blocks: 0 };
    var cols = o.gridCols, rows = o.gridRows;
    var bw = Math.max(1, Math.floor(W / cols));
    var bh = Math.max(1, Math.floor(h / rows));
    var scores = [], matching = 0, comparable = 0, flat = 0;
    var minVar = o.flatMinVar;

    for (var r = 0; r < rows; r++) {
      var y = r * bh;
      if (y + bh > h) break;
      for (var c = 0; c < cols; c++) {
        var x = c * bw;
        if (x + bw > W) break;
        var gd = 0, ed = 0, n = 0;
        var sa = 0, sa2 = 0;
        for (var yy = y; yy < y + bh; yy += 2) {
          var ai = (aTop + yy) * W, bi = (bTop + yy) * W;
          for (var xx = x; xx < x + bw; xx += 2) {
            var av = a[ai + xx], bv = b[bi + xx];
            gd += Math.abs(av - bv);
            var xn = Math.min(xx + 1, W - 1);
            ed += Math.abs((av - a[ai + xn]) - (bv - b[bi + xn]));
            sa += av; sa2 += av * av;
            n++;
          }
        }
        if (!n) continue;
        // 平坦块（纯色背景、大片留白）弃权：它对不上也不说明问题，
        // 对得上更是必然（两边都是同一个常数），不能当作匹配证据。
        var meanA = sa / n;
        if (sa2 / n - meanA * meanA < minVar) { flat++; continue; }
        var bs = 0.7 * (gd / n) + 0.3 * (ed / n);
        scores.push(bs);
        comparable++;
        if (bs < o.blockDiff) matching++;
      }
    }
    if (!scores.length || comparable < o.minScoredBlocks) {
      return { score: Infinity, consensus: 0, blocks: comparable, median: Infinity, flat: flat };
    }
    scores.sort(function (x, y) { return x - y; });
    var cut = Math.max(1, Math.floor(scores.length * 0.1));
    var trimmed = scores.slice(cut, scores.length - cut);
    var sum = 0;
    for (var i = 0; i < trimmed.length; i++) sum += trimmed[i];
    // 中位数与截尾均值并列返回：截尾均值只丢掉 10% 的极端块，
    // 挡不住「重叠区里有 30% 的画面在两帧之间变了」（视频、动图、轮播广告）。
    // 中位数由多数稳定块决定，是内容局部变化时唯一可靠的信号。
    return {
      score: sum / Math.max(1, trimmed.length),
      median: scores[Math.floor(scores.length / 2)],
      consensus: 100 * matching / comparable,
      blocks: comparable,
      flat: flat
    };
  }

  function median(values) {
    var v = values.slice().sort(function (x, y) { return x - y; });
    return v[(v.length / 2) | 0];
  }
  function stddev(values, mean) {
    if (values.length < 2) return 0;
    var s = 0;
    for (var i = 0; i < values.length; i++) s += (values[i] - mean) * (values[i] - mean);
    return Math.sqrt(s / values.length);
  }

  /**
   * 探测固定 chrome（顶栏/底栏）在 A 坐标系里的边界。
   *
   * 判据：滚动截图里顶栏/底栏是固定的，同一行 y 在 A、B 两帧上**零位移**重合，
   * 灰度差接近 0；而内容区同一行在下一帧已经滚走了，差得很多。
   * 从图的最上/最下逐行往里走，遇到第一行不匹配就停。
   *
   * 返回 { top, bottom, bottomRows }：top = 顶部固定行数，
   * bottom = H - 底部固定行数（绝对行号）。
   * 两侧都没测到（top=0 且 bottom=H）说明这张图没有固定 chrome
   * （例如 QQ 空间信息流：底部的广告条和「说点什么吧」输入框都随内容滚动）。
   */
  function detectChrome(a, b, opts) {
    var o = {};
    for (var k in DEFAULTS) o[k] = DEFAULTS[k];
    if (opts) for (var k2 in opts) o[k2] = opts[k2];

    var W = a.width, H = a.height;
    if (W !== b.width || H !== b.height || !a.data || !b.data) {
      return { top: 0, bottom: H, bottomRows: 0 };
    }

    var A = a.data, B = b.data;
    var thr = o.chromeRowDiff;
    var maxBand = Math.max(1, Math.round(H * o.chromeMaxRatio));
    var colStep = 4;

    function rowDiff(y) {
      var d = 0, n = 0;
      for (var x = 0; x < W; x += colStep) { d += Math.abs(A[y * W + x] - B[y * W + x]); n++; }
      return n ? d / n : Infinity;
    }

    var top = 0;
    for (var i = 0; i < maxBand; i++) {
      if (rowDiff(i) < thr) top = i + 1; else break;
    }
    var bot = 0;
    for (var j = 0; j < maxBand; j++) {
      if (rowDiff(H - 1 - j) < thr) bot = j + 1; else break;
    }
    return { top: top, bottom: H - bot, bottomRows: bot };
  }

  /**
   * 会话级结构分类（v15）。
   *
   * 一组截图来自同一个 App 的同一个页面，顶部 / 底部固定带（chrome）是常量，
   * 而逐对探测会被动态元素（时间、转圈图标、动画）打断，忽高忽低。
   * 这里跨所有相邻对做行级投票，并把两条独立证据取较大者：
   *
   *   1) 零位移稳定带：同一行在多数相邻对里零位移重合（或整行平坦）。
   *      固定 chrome 在滚动时不动，内容行在同一 y 上不是同一处内容。
   *   2) 滚动映射下的内容首行：B 的第 y 行与 A 的第 (H-ov+y) 行匹配 → 内容。
   *      第一个满足的 y 就是内容区上沿。
   *
   * 为什么要取较大者：iOS 26 的毛玻璃 header 会把下层内容透出来，
   * 滚动映射会「看穿」header，把内容首行判得偏上（微信聊天 118 vs 真实 140）；
   * 而零位移投票在 header 下沿有下边框/阴影时会略偏下。
   * 两者取 max 后，8 组实测顶部带全部覆盖真实 header（宁可多跳几行，由 A 的像素补上）。
   *
   * 底栏：半透明 dock（IT之家实测）背景随内容变，零位移灰度差永远 > 6，
   * 只有最底部 6 行通过；但 dock 内图标/文字的水平边缘位置固定，多数帧重合。
   * 两个判据取较大者。
   *
   * @param images   同尺寸灰度图数组 [{width,height,data}]
   * @param overlaps 相邻对重叠量（与 images 同一坐标系，长度 n-1，可空）
   * @returns {topRatio, bottomRatio, topRows, bottomRows, topKind, bottomKind, type}
   */
  function chromeProfile(images, overlaps, opts) {
    var o = {};
    for (var k in DEFAULTS) o[k] = DEFAULTS[k];
    if (opts) for (var k2 in opts) o[k2] = opts[k2];

    var none = {
      topRows: Math.round(o.contentTopRatio * (images && images[0] ? images[0].height : 0)),
      bottomRows: 0,
      topRatio: o.contentTopRatio, bottomRatio: 0,
      topKind: 'status', bottomKind: 'none', type: 'plain'
    };
    var n = images && images.length;
    if (!n || !images[0] || !images[0].data) return none;
    var W = images[0].width, H = images[0].height;
    for (var z = 1; z < n; z++) {
      if (!images[z] || images[z].width !== W || images[z].height !== H || !images[z].data) return none;
    }
    none.topRows = Math.round(o.contentTopRatio * H);
    none.topRatio = o.contentTopRatio;
    if (n < 2) return none;

    var colStep = 4;
    var pairs = n - 1;

    function rowStat(A, B, y) {
      var d = 0, close = 0, cnt = 0;
      for (var x = 0; x < W; x += colStep) {
        var v = Math.abs(A[y * W + x] - B[y * W + x]);
        d += v; if (v < 8) close++; cnt++;
      }
      return { mean: d / cnt, close: close / cnt };
    }
    function rowTex(A, y) {
      var s = 0, s2 = 0, cnt = 0;
      for (var x = 0; x < W; x += 2) { var v = A[y * W + x]; s += v; s2 += v * v; cnt++; }
      var m = s / cnt;
      return s2 / cnt - m * m;
    }
    function rowDiffCross(A, ay, B, by) {
      var d = 0, cnt = 0;
      for (var x = 0; x < W; x += colStep) { d += Math.abs(A[ay * W + x] - B[by * W + x]); cnt++; }
      return d / cnt;
    }
    function edgeCoincide(A, B, y) {
      var both = 0, cnt = 0;
      for (var x = 0; x < W - 1; x++) {
        var ea = Math.abs(A[y * W + x + 1] - A[y * W + x]) > o.chromeEdgeThr;
        var eb = Math.abs(B[y * W + x + 1] - B[y * W + x]) > o.chromeEdgeThr;
        if (ea && eb) both++;
        cnt++;
      }
      return both / cnt;
    }
    // 边缘 Jaccard：强边集合的重合度。相比「整行重合率」，小图标也能被看见。
    function edgeJaccard(A, B, y) {
      var both = 0, any = 0;
      for (var x = 0; x < W - 1; x++) {
        var ea = Math.abs(A[y * W + x + 1] - A[y * W + x]) > o.chromeJacThr;
        var eb = Math.abs(B[y * W + x + 1] - B[y * W + x]) > o.chromeJacThr;
        if (ea && eb) both++;
        if (ea || eb) any++;
      }
      return any >= o.chromeJacMinEdges ? both / any : 0;
    }
    function jacRuns(vals, len) {
      var runs = [], st = -1, miss = 0;
      for (var i = 0; i < len; i++) {
        if (vals[i] >= o.chromeJacMin) { if (st < 0) st = i; miss = 0; }
        else if (st >= 0) {
          miss++;
          if (miss > o.chromeJacGap) {
            var end = i - miss;
            if (end - st + 1 >= o.chromeJacRun) runs.push([st, end]);
            st = -1; miss = 0;
          }
        }
      }
      if (st >= 0 && len - 1 - st + 1 >= o.chromeJacRun) runs.push([st, len - 1]);
      return runs;
    }

    // ---- 顶部证据 1：跨对零位移投票 ----
    var maxTop = Math.min(Math.round(H * o.chromeMaxRatio), H - 2);
    var staticVote = new Array(maxTop);
    for (var y = 0; y < maxTop; y++) {
      var vote = 0;
      for (var i = 1; i < n; i++) {
        var st = rowStat(images[i - 1].data, images[i].data, y);
        if (st.mean < o.chromeRowDiff || st.close > 0.55) vote++;
      }
      staticVote[y] = vote / pairs;
    }
    function walkBand(arr, ratio, gap) {
      var last = -1, miss = 0;
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] >= ratio) { last = i; miss = 0; }
        else { miss++; if (miss > gap) break; }
      }
      return last + 1;
    }
    var stableTop = walkBand(staticVote, o.chromeVoteRatio, o.chromeGapRows);

    // ---- 顶部证据 2：滚动映射下的内容首行 ----
    var mappedTop = 0;
    if (overlaps && overlaps.length === pairs) {
      var firstContent = -1;
      for (var y2 = 0; y2 < maxTop; y2++) {
        var ev = 0;
        for (var j = 1; j < n; j++) {
          var ov = overlaps[j - 1];
          if (!(ov > 0) || ov >= H) continue;
          var d = H - Math.round(ov);
          if (y2 + d >= H) continue;
          var d0 = rowDiffCross(images[j - 1].data, y2, images[j].data, y2);
          var dS = rowDiffCross(images[j - 1].data, y2 + d, images[j].data, y2);
          var tex = (rowTex(images[j - 1].data, y2 + d) + rowTex(images[j].data, y2)) / 2;
          // 有纹理的内容行才算证据；平坦行两边都可能是纯色，会误判
          if (tex > 8 && dS < 12 && dS < d0 * 0.7) ev++;
        }
        if (ev / pairs >= 0.6) { firstContent = y2; break; }
      }
      mappedTop = firstContent > 0 ? firstContent : 0;
    }

    // ---- 底栏证据 1：严格零位移带 ----
    var maxBot = Math.min(Math.round(H * o.chromeMaxRatio), H - 2);
    var botStrict = new Array(maxBot);
    for (var k = 0; k < maxBot; k++) {
      var yb = H - 1 - k, vote2 = 0;
      for (var i2 = 1; i2 < n; i2++) {
        var st2 = rowStat(images[i2 - 1].data, images[i2].data, yb);
        if (st2.mean < o.chromeRowDiff) vote2++;
      }
      botStrict[k] = vote2 / pairs;
    }
    var strictBot = walkBand(botStrict, 0.999, 2);

    // ---- 底栏证据 2：边缘重合带（半透明 dock） ----
    var edgeBot = 0;
    var edgeLimit = Math.min(maxBot, Math.round(H * o.chromeEdgeSimplify));
    if (edgeLimit > 0) {
      var edgeVal = new Array(edgeLimit);
      for (var k2 = 0; k2 < edgeLimit; k2++) {
        var ye = H - 1 - k2, s = 0;
        for (var i3 = 1; i3 < n; i3++) s += edgeCoincide(images[i3 - 1].data, images[i3].data, ye);
        edgeVal[k2] = s / pairs;
      }
      // 平滑，避免单行噪声把带切断
      var sm = new Array(edgeLimit);
      for (var k3 = 0; k3 < edgeLimit; k3++) {
        var sum = 0, cnt2 = 0;
        for (var q = -3; q <= 3; q++) {
          var kk = k3 + q;
          if (kk >= 0 && kk < edgeLimit) { sum += edgeVal[kk]; cnt2++; }
        }
        sm[k3] = sum / cnt2;
      }
      // 从底往上找最靠下的、长度 ≥ chromeEdgeRun 的高边缘带，取其上沿
      var run = 0;
      for (var k4 = 0; k4 < edgeLimit; k4++) {
        if (sm[k4] >= o.chromeEdgeRatio) { run++; if (run >= o.chromeEdgeRun) edgeBot = k4 + 1; }
        else run = 0;
      }
    }

    // ---- 底部证据 3：悬浮 UI 的边缘 Jaccard ----
    // 液态玻璃/悬浮按钮不在底边、下面还有内容，前两条判据都够不到；
    // 取底部区域里最靠上的一段固定边带（图标/文字边缘逐帧重合），
    // 加上圆角/阴影留白，作为整个底浮层的顶。
    var jacTop = 0, jacBot = 0;
    var jacMargin = Math.max(4, Math.round(H * o.chromeJacMarginRatio));
    var jacZone = Math.min(maxBot, Math.round(H * o.chromeJacZone));
    if (jacZone > 0) {
      var jt = new Array(jacZone), jb = new Array(jacZone);
      for (var yj = 0; yj < jacZone; yj++) {
        var stJ = 0, sbJ = 0;
        for (var i4 = 1; i4 < n; i4++) {
          stJ += edgeJaccard(images[i4 - 1].data, images[i4].data, yj);
          sbJ += edgeJaccard(images[i4 - 1].data, images[i4].data, H - 1 - yj);
        }
        jt[yj] = stJ / pairs;
        jb[yj] = sbJ / pairs;
      }
      var runsT = jacRuns(jt, jacZone);
      var runsB = jacRuns(jb, jacZone);
      // 顶部取最靠下的一段（header 的按钮/标题），底部取最靠上的一段（悬浮按钮）
      if (runsT.length) jacTop = runsT[runsT.length - 1][1] + 1 + jacMargin;
      if (runsB.length) jacBot = runsB[runsB.length - 1][1] + 1 + jacMargin;
    }

    var topRows = Math.max(stableTop, mappedTop, Math.min(maxTop, jacTop));
    topRows = Math.min(maxTop, topRows + Math.round(H * o.chromePadRatio));
    var bottomRows = Math.min(maxBot, Math.max(strictBot, edgeBot, Math.min(maxBot, jacBot)));
    var topRatio = topRows / H, bottomRatio = bottomRows / H;

    // 分类：顶部带显著高于状态栏基线 → 含 header
    var statusBase = Math.round(H * o.chromeStatusBase);
    var topKind = topRows > statusBase * o.chromeHeaderFactor ? 'header' : 'status';
    var bottomKind = bottomRows >= Math.max(4, Math.round(H * 0.015)) ? 'dock' : 'none';
    var type;
    if (topKind === 'header' && bottomKind === 'dock') type = 'top+bottom';
    else if (topKind === 'header') type = 'top';
    else if (bottomKind === 'dock') type = 'status+bottom';
    else type = 'status';

    return {
      topRows: topRows, bottomRows: bottomRows,
      topRatio: topRatio, bottomRatio: bottomRatio,
      topKind: topKind, bottomKind: bottomKind, type: type,
      stableTop: stableTop, mappedTop: mappedTop, strictBot: strictBot, edgeBot: edgeBot,
      jacTop: jacTop, jacBot: jacBot,
      pairs: pairs
    };
  }

  /**
   * 接缝带统计：把「B 的第 y 行」与「A 的第 (y+H-ov) 行」逐行比较，
   * 只看 [顶带下沿, ov-底带] 之间、至少一侧有纹理的行。
   * 返回 { med, pass, n }：逐行平均灰度差的中位数 / 差 <8 的行占比 / 有效行数。
   */
  function seamBand(A, B, W, H, ov, top, bottomRows, maxRows, o) {
    var d = H - ov;
    var end = Math.min(H - 6, ov - bottomRows, top + maxRows);
    var vals = [];
    for (var y = top; y < end; y++) {
      var ay = y + d;
      if (ay >= H - 6) break;
      // 平坦行弃权：纯色留白在两边都是常数，差为 0 只能证明「都没内容」
      if (rowVar(A, W, ay) < o.flatMinVar && rowVar(B, W, y) < o.flatMinVar) continue;
      var rd = 0, c = 0;
      for (var x = 0; x < W; x += 2) { rd += Math.abs(A[ay * W + x] - B[y * W + x]); c++; }
      vals.push(rd / c);
    }
    vals.sort(function (a, b) { return a - b; });
    var pass = 0;
    for (var i = 0; i < vals.length; i++) if (vals[i] < 8) pass++;
    return {
      n: vals.length,
      med: vals.length ? vals[vals.length >> 1] : Infinity,
      pass: vals.length ? pass / vals.length : 0
    };
  }

  function rowVar(D, W, y) {
    var s = 0, s2 = 0, n = 0;
    for (var x = 0; x < W; x += 2) { var v = D[y * W + x]; s += v; s2 += v * v; n++; }
    var m = s / n;
    return s2 / n - m * m;
  }

  /**
   * 找一张图在顶带附近的第一行「有纹理的内容」。
   * 直连（两张图没有重叠）时从这一行开始画，避免顶带留白/测量误差把
   * 首行文字的上半截切掉。顶带本身是按静态 UI 测的，不一定等于内容首行。
   */
  function entryRow(gray, topRows, opts) {
    if (!gray || !gray.data) return null;
    var o = {};
    for (var k in DEFAULTS) o[k] = DEFAULTS[k];
    if (opts) for (var k2 in opts) o[k2] = opts[k2];
    var W = gray.width, H = gray.height;
    var lo = Math.max(0, Math.round(topRows) - Math.round(H * 0.008));
    var hi = Math.min(H - 1, Math.round(topRows) + Math.round(H * 0.06));
    for (var y = lo; y <= hi; y++) {
      if (rowVar(gray.data, W, y) > o.flatMinVar) return y;
    }
    return null;
  }

  /**
   * 会话级接缝复核：对每对相邻图的检测重叠量做接缝处复核 + 吸附。
   * @param images   同尺寸灰度图数组
   * @param overlaps 检测坐标系下的重叠量数组（长度 n-1）
   * @param profile  chromeProfile 的返回值
   * @returns { overlaps: number[], seams: [{raw, overlap, med, n, noOverlap, verified}] }
   */
  function refineSeams(images, overlaps, profile, opts) {
    var o = {};
    for (var k in DEFAULTS) o[k] = DEFAULTS[k];
    if (opts) for (var k2 in opts) o[k2] = opts[k2];

    var n = images.length;
    var out = { overlaps: [], seams: [] };
    if (!n || n < 2 || !profile) {
      out.overlaps = (overlaps || []).slice();
      return out;
    }
    var W = images[0].width, H = images[0].height;
    var top = Math.round(profile.topRatio * H);
    var bot = Math.round(profile.bottomRows || 0);

    for (var i = 1; i < n; i++) {
      var raw = Math.round(overlaps[i - 1] || 0);
      var rec = { raw: raw, overlap: raw, med: null, n: 0, pass: 0, noOverlap: false, verified: false };
      if (!(raw > 0) || raw >= H - 8) {
        rec.overlap = 0; rec.noOverlap = true; rec.med = Infinity;
        out.overlaps.push(0); out.seams.push(rec); continue;
      }
      // 内容区互不覆盖：顶带 + 底带已经吃掉整个重叠量
      if (raw <= top + bot) {
        rec.overlap = 0; rec.noOverlap = true; rec.med = Infinity;
        out.overlaps.push(0); out.seams.push(rec); continue;
      }
      if (!o.seamVerify) { out.overlaps.push(raw); out.seams.push(rec); continue; }

      var A = images[i - 1].data, B = images[i].data;
      var lo = Math.max(top + bot + 1, raw - o.seamSearchRadius);
      var hi = Math.min(H - 16, raw + o.seamSearchRadius);
      var best = null;
      var meds = {};
      for (var ov = lo; ov <= hi; ov++) {
        var st = seamBand(A, B, W, H, ov, top, bot, o.seamBandRows, o);
        if (st.n < o.seamMinRows) continue;
        meds[ov] = st.med;
        if (!best || st.med < best.med || (st.med === best.med && Math.abs(ov - raw) < Math.abs(best.ov - raw))) {
          best = { ov: ov, med: st.med, n: st.n, pass: st.pass };
        }
      }
      if (!best) {
        // 证据不足（接缝处全是留白）：保留原值，由检测层自己的置信度决定
        out.overlaps.push(raw); out.seams.push(rec); continue;
      }
      // 亚像素滚动：最优中位数可能偏高，但只要它相对邻域是一个「深坑」，
      // 就说明这里确实对上了；真正不重叠的接缝是平的。
      var neighbor = Infinity;
      for (var ov2 = Math.max(lo, best.ov - 4); ov2 <= Math.min(hi, best.ov + 4); ov2++) {
        if (Math.abs(ov2 - best.ov) < 2) continue;
        if (meds[ov2] != null && meds[ov2] < neighbor) neighbor = meds[ov2];
      }
      rec.med = best.med; rec.n = best.n; rec.pass = best.pass;
      rec.neighbor = isFinite(neighbor) ? neighbor : null;
      rec.sharp = isFinite(neighbor) && best.med <= o.seamSharpRatio * neighbor;
      if (best.med <= o.seamSnapGate || rec.sharp) {
        rec.overlap = best.ov;
        rec.verified = best.ov !== raw;
        out.overlaps.push(best.ov);
      } else {
        // 接缝处怎么对都对不上：两张图内容上并不重叠（换页 / 滚动跨过了一屏）
        rec.overlap = 0;
        rec.noOverlap = true;
        out.overlaps.push(0);
      }
      out.seams.push(rec);
    }
    return out;
  }

  function failure(reason, extra) {
    var r = { ok: false, overlap: 0, reason: reason, lowConfidence: true };
    if (extra) for (var k in extra) r[k] = extra[k];
    return r;
  }

  /**
   * 全区间重叠扫描：遍历 ov，直接比较「A 底部 ov 行」与「B 顶部 ov 行」。
   * 这是重叠的定义式判据，比锚点小块更可靠（锚点容易落在重复/低纹理区产生假阳性）。
   * 返回按分数升序的若干候选 { overlap, score }。
   */
  function scanOverlap(a, b, W, H, o, top, bottom) {
    var minOv = Math.max(8, Math.round(H * o.scanMinOverlapRatio));
    var maxOv = Math.min(H - 8, Math.round(H * o.scanMaxOverlapRatio));
    var coarse = [];
    var step = o.scanStep;
    // 比较「A 底部 ov 行」与「B 顶部 ov 行」，只取内容区 [top, bottom)。
    //
    // 窗口必须同时落在 A、B 两边的内容区内：B 行 y ∈ [top, bottom)，
    // 且 A 行 (H-ov+y) 也必须 ∈ [top, bottom)，于是
    //   y ∈ [top, min(ov, bottom, bottom-(H-ov)))
    // 旧实现漏掉了 `bottom-(H-ov)` 这一项：ov 小时 A 端窗口会整体滑进底栏
    // （输入框/快捷表情栏），那里是均匀白区，平均灰度差≈0，于是小 ov 成为假峰。
    // 真机 5 张淘宝聊天截图实测：真值 ov≈775 被误判成 247，选中的窗口只有 12 行
    // 且全部落在白色输入框里。加上该项后 4 条接缝全部命中真值（775/749/879/639）。
    var minRows = Math.max(16, Math.round((bottom - top) * o.scanMinRowsRatio));
    // 行纹理预计算：扫描只统计「至少一侧有纹理」的行。深色长文/聊天页的
    // 大片留白在任意重叠量上都给出 0 差，会把空白区选成接缝（实测 ChatGPT
    // 一条接缝因此漏掉 400 行真实重叠）。
    var texA = new Float32Array(H), texB = new Float32Array(H);
    for (var ty = 0; ty < H; ty++) {
      texA[ty] = rowVar(a, W, ty);
      texB[ty] = rowVar(b, W, ty);
    }
    function windowScore(ov) {
      var aTop = H - ov;
      var lo = top, hi = Math.min(ov, bottom, bottom - aTop);
      if (hi - lo < minRows) return Infinity;
      var sum = 0, n = 0;
      for (var y = lo; y < hi; y += 2) {
        if (texA[aTop + y] < o.flatMinVar && texB[y] < o.flatMinVar) continue;
        var rd = 0, c = 0;
        for (var x = 0; x < W; x += 4) {
          rd += Math.abs(a[(aTop + y) * W + x] - b[y * W + x]);
          c++;
        }
        sum += rd / c; n++;
      }
      // 有效纹理行不足：这一处没有证据，不能靠空白区拿满分
      if (n < Math.max(8, Math.round((hi - lo) * 0.12))) return Infinity;
      return sum / n;
    }
    for (var ov = minOv; ov <= maxOv; ov += step) {
      var d = windowScore(ov);
      if (d < Infinity) coarse.push({ ov: ov, score: d });
    }
    coarse.sort(function (x, y) { return x.score - y.score; });

    var basins = [];
    for (var i = 0; i < coarse.length && basins.length < o.maxCandidates; i++) {
      var c = coarse[i];
      var dup = false;
      for (var j = 0; j < basins.length; j++) {
        if (Math.abs(basins[j].ov - c.ov) <= step * 2) { dup = true; break; }
      }
      if (!dup) basins.push(c);
    }
    var refined = [];
    for (var k = 0; k < basins.length; k++) {
      var center = basins[k].ov;
      var best = { ov: center, score: basins[k].score };
      for (var dd = -o.scanRefineRadius; dd <= o.scanRefineRadius; dd++) {
        var ov2 = center + dd;
        if (ov2 < minOv || ov2 > maxOv) continue;
        var d2 = windowScore(ov2);
        if (d2 < best.score) best = { ov: ov2, score: d2 };
      }
      refined.push(best);
    }
    refined.sort(function (x, y) { return x.score - y.score; });
    return refined;
  }

  /**
   * 块级 ZNCC 扫描：对每个候选重叠量，按 21×9 网格逐块算零均值归一化互相关，
   * 用块成本的中位数作为该候选的分数。
   *
   * 为什么用中位数：视频/轮播/广告在两次截图之间会变，这些块的相关性会崩掉，
   * 但它们只占少数；中位数由稳定的多数块决定，不会被少数块带偏。
   *
   * 成本定义 cost = (1 - z) * 85：z=1（完全一致）→ 0，z=0（不相关）→ 85，
   * 与 L1 灰度差的量纲大致对齐，便于复用同一套阈值直觉。
   */
  function znccRegion(a, b, W, aTop, bTop, h, o) {
    if (h < 2) return { cost: Infinity, median: Infinity, consensus: 0, blocks: 0 };
    var cols = o.gridCols, rows = o.gridRows;
    var bw = Math.max(1, Math.floor(W / cols));
    var bh = Math.max(1, Math.floor(h / rows));
    // 块太小的时候，块内采样点可能全落在同一个纹理单元里，方差为 0，
    // ZNCC 会退化成「两个常数相等 → cost 0」的假完美匹配。
    // 实测：300 行高的图、重叠 37 行时窗口只有 19 行，bh=2，能骗出 cost=0。
    // 低于 4×4 的块没有统计意义，直接判定该重叠量不可评。
    if (bw < 4 || bh < 4) return { cost: Infinity, median: Infinity, consensus: 0, blocks: 0 };
    var costs = [], matching = 0, comparable = 0;
    var minVar = o.znccMinVar;

    for (var r = 0; r < rows; r++) {
      var y = r * bh;
      if (y + bh > h) break;
      for (var c = 0; c < cols; c++) {
        var x = c * bw;
        if (x + bw > W) break;
        var sa = 0, sb = 0, n = 0;
        for (var yy = y; yy < y + bh; yy += 2) {
          var ai = (aTop + yy) * W, bi = (bTop + yy) * W;
          for (var xx = x; xx < x + bw; xx += 2) {
            sa += a[ai + xx]; sb += b[bi + xx]; n++;
          }
        }
        if (n < 8) continue;
        var ma = sa / n, mb = sb / n;
        var va = 0, vb = 0, cov = 0;
        for (var y2 = y; y2 < y + bh; y2 += 2) {
          var ai2 = (aTop + y2) * W, bi2 = (bTop + y2) * W;
          for (var x2 = x; x2 < x + bw; x2 += 2) {
            var da = a[ai2 + x2] - ma, db = b[bi2 + x2] - mb;
            va += da * da; vb += db * db; cov += da * db;
          }
        }
        va /= n; vb /= n; cov /= n;
        // 两边都是平坦块 → 弃权（与 scoreRegion 的 flatMinVar 一致）。
        // 不能算「cost 0 命中」：纯黑留白在任意重叠量上都会给出完美分，
        // 实测 ChatGPT 一条接缝因此把空白区当成了接缝（漏掉真实重叠 400 行）。
        if (va < minVar && vb < minVar) continue;
        comparable++;
        var cost;
        if (va < minVar || vb < minVar) {
          cost = 85; // 一边有纹理一边没有，必然不是同一处
        } else {
          var z = cov / Math.sqrt(va * vb);
          if (z > 1) z = 1; else if (z < -1) z = -1;
          cost = (1 - z) * 85;
        }
        costs.push(cost);
        if (cost < o.znccAccept) matching++;
      }
    }
    if (!costs.length) return { cost: Infinity, median: Infinity, consensus: 0, blocks: 0 };
    costs.sort(function (x, y) { return x - y; });
    return {
      cost: costs[Math.floor(costs.length / 2)],
      median: costs[Math.floor(costs.length / 2)],
      consensus: comparable ? (matching / comparable) * 100 : 0,
      blocks: comparable
    };
  }

  /**
   * ZNCC 版全区间扫描：与 scanOverlap 同样的窗口约束与粗搜/精搜流程，
   * 只是度量换成块级 ZNCC 中位数。
   */
  function scanOverlapZncc(a, b, W, H, o, top, bottom) {
    var minOv = Math.max(8, Math.round(H * o.scanMinOverlapRatio));
    var maxOv = Math.min(H - 8, Math.round(H * o.scanMaxOverlapRatio));
    var step = o.scanStep;
    var minRows = Math.max(16, Math.round((bottom - top) * o.scanMinRowsRatio));
    var coarse = [];
    function scoreAt(ov) {
      var aTop = H - ov;
      var lo = top, hi = Math.min(ov, bottom, bottom - aTop);
      if (hi - lo < minRows) return Infinity;
      return znccRegion(a, b, W, aTop + lo, lo, hi - lo, o).cost;
    }
    for (var ov = minOv; ov <= maxOv; ov += step) {
      var d = scoreAt(ov);
      if (d < Infinity) coarse.push({ ov: ov, score: d });
    }
    coarse.sort(function (x, y) { return x.score - y.score; });
    var basins = [];
    for (var i = 0; i < coarse.length && basins.length < o.maxCandidates; i++) {
      var cc = coarse[i], dup = false;
      for (var j = 0; j < basins.length; j++) {
        if (Math.abs(basins[j].ov - cc.ov) <= step * 2) { dup = true; break; }
      }
      if (!dup) basins.push(cc);
    }
    var refined = [];
    for (var k = 0; k < basins.length; k++) {
      var center = basins[k].ov;
      var best = { ov: center, score: basins[k].score };
      for (var dd = -o.scanRefineRadius; dd <= o.scanRefineRadius; dd++) {
        var ov2 = center + dd;
        if (ov2 < minOv || ov2 > maxOv) continue;
        var d2 = scoreAt(ov2);
        if (d2 < best.score) best = { ov: ov2, score: d2 };
      }
      refined.push(best);
    }
    refined.sort(function (x, y) { return x.score - y.score; });
    return refined;
  }

  /**
   * 单次检测（窄/宽窗口都走这里）。
   * a/b: { width, height, data: Uint8Array(width*height) }
   * state: { recent: number[] }（可选，最近已确认的 overlap）
   */
  function detectOnce(a, b, o, state, metric) {
    var W = a.width, H = a.height;
    if (W !== b.width || H !== b.height || !a.data || !b.data || a.data.length !== W * H || b.data.length !== W * H) {
      return failure('size_mismatch');
    }
    var top = Math.round(o.contentTopRatio * H);
    var bottom = Math.round(o.contentBottomRatio * H);

    // 主判据：全区间重叠扫描（A 底部 ov 行 vs B 顶部 ov 行）
    var useZncc = metric === 'zncc';
    var scan = useZncc
      ? scanOverlapZncc(a.data, b.data, W, H, o, top, bottom)
      : scanOverlap(a.data, b.data, W, H, o, top, bottom);
    var scanReject = useZncc ? o.znccMedianGate : o.acceptDiff * 2;
    if (!scan.length || scan[0].score > scanReject) {
      return failure('no_match', { score: scan.length ? scan[0].score : Infinity });
    }

    // 用 scoreRegion 精算各候选（分块灰度+梯度，给出 consensus）
    var inset = Math.min(top, Math.max(2, Math.floor(H * 0.02)));
    var seen = [];
    var candidates = [];
    function addCandidate(ov, prior, coarseScore) {
      if (ov <= 0 || ov >= H) return;
      var gap = o.candidateGapRatio * H;
      for (var i = 0; i < seen.length; i++) if (Math.abs(seen[i] - ov) < gap) return;
      seen.push(ov);
      var aTop = Math.max(0, H - ov + inset);
      var bTop = inset;
      var hh = Math.max(2, Math.min(ov - 2 * inset, H - aTop));
      // 排序键统一由全区间扫描给出（扫描是重叠的定义式判据）；
      // scoreRegion 只在 L1 度量下提供 consensus 作为置信度参考。
      // ZNCC 度量下 consensus 也来自 ZNCC 块，语义一致。
      var s = useZncc
        ? znccRegion(a.data, b.data, W, aTop, bTop, hh, o)
        : scoreRegion(a.data, b.data, W, aTop, bTop, hh, o);
      s.score = coarseScore != null ? coarseScore : s.score;
      candidates.push({ overlap: ov, score: s.score, consensus: s.consensus, median: s.median, prior: !!prior });
    }
    for (var si = 0; si < scan.length && candidates.length < o.maxCandidates; si++) {
      addCandidate(scan[si].ov, false, scan[si].score);
    }
    // 轨迹先验：期望附近补充候选，但不覆盖视觉证据
    if (state && state.recent && state.recent.length >= 2) {
      var expected = median(state.recent);
      var sd = stddev(state.recent, expected);
      if (sd < o.trajStable) {
        for (var t = -o.trajRadius; t <= o.trajRadius; t += o.coarseStep) {
          var eov = Math.round(expected + t);
          var escore = Infinity;
          for (var q = 0; q < scan.length; q++) {
            if (Math.abs(scan[q].ov - eov) < o.coarseStep * 2) { escore = scan[q].score; break; }
          }
          if (escore < o.goodDiff * 2) addCandidate(eov, true, escore);
        }
      }
    }

    // 排序键：score 与 median 的加权。median 缺失（Infinity）时退化为纯 score。
    var mw = o.rankMedianWeight;
    function rankOf(c) {
      var m = (c.median != null && isFinite(c.median)) ? c.median : c.score;
      return c.score * (1 - mw) + m * mw;
    }
    candidates.sort(function (x, y) { return rankOf(x) - rankOf(y); });
    var best = candidates[0] || { overlap: scan[0].ov, score: scan[0].score, consensus: 0 };

    // 轨迹消歧：连续滚动步长相近时，若轨迹窗口内存在视觉分数接近最优的候选，
    // 优先选它（重复内容会产生多个并列视觉峰，轨迹是可靠的先验）。
    if (state && state.recent && state.recent.length >= 1) {
      var exp2 = median(state.recent);
      var sd2 = stddev(state.recent, exp2);
      if (sd2 <= o.trajStable) {
        for (var ti = 0; ti < candidates.length; ti++) {
          var c = candidates[ti];
          if (Math.abs(c.overlap - exp2) <= o.trajRadius &&
              c.score - best.score < Math.max(3, o.leadMin * 2)) {
            best = c;
            break;
          }
        }
      }
    }
    var second = candidates[1] || { score: Infinity };
    var lead = second.score - best.score;
    var effectiveLeadMin = best.score < o.goodDiff / 3 ? o.leadMin / 4 : o.leadMin;
    // 三个门槛任一「极强」即可放行：
    //  - consensus 高：绝大多数分块都对得上（理想情况）
    //  - 或者 score 极低且 lead 极大：真机截图经过 JPEG 有损压缩后，
    //    分块共识率会被压缩噪声压到 60~80，但分数和领先幅度依然毫无歧义，
    //    此时再要求 consensus>=85 会给出假警报，让「待确认」变成噪音。
    //  - 或者 median 低：重叠区里含视频/轮播等会变的画面时，截尾均值 score
    //    会被这些块拉高，而中位数仍由稳定的多数块决定（实测真匹配 median
    //    1.2~7.4，错误匹配 24.8~126.5，有 3 倍以上间隔）。
    // 阈值在 ZNCC 度量下要换算：cost 的量纲是 (1-z)*85，
    // 对应到「好/尚可」大约是 25 / 40（L1 的 goodDiff=12 大约等价于 z≈0.86）。
    var goodTh = useZncc ? 25 : o.goodDiff;
    var strongTh = useZncc ? 8 : o.goodDiff / 3;
    var strongScore = best.score < strongTh;
    var strongLead = lead >= (useZncc ? 6 : o.leadMin * 4);
    var cleanMedian = best.median != null && best.median < goodTh;
    var visualOk = (best.score < goodTh &&
      (best.consensus >= o.minConsensus || (strongScore && strongLead))) || cleanMedian;
    var lowConfidence = !(visualOk && lead >= effectiveLeadMin);

    return {
      ok: true,
      overlap: Math.round(best.overlap),
      rawOverlap: Math.round(best.overlap),
      score: best.score,
      median: best.median,
      consensus: best.consensus,
      lead: lead,
      lowConfidence: lowConfidence,
      scanTop: scan.slice(0, 3).map(function (x) {
        return { ov: x.ov, score: Math.round(x.score * 10) / 10 };
      }),
      candidates: candidates.length,
      stage: 1,
      message: lowConfidence ? '低置信度，建议手动核对重叠量' : ''
    };
  }

  /**
   * 单点 ZNCC 复核：给定重叠量，算这一处的块级 ZNCC 中位数是否够好。
   * 用于在采信一个「看起来分数不错」的候选之前做最后确认。
   */
  function verifyZncc(a, b, o, ov) {
    var W = a.width, H = a.height;
    if (W !== b.width || H !== b.height || !a.data || !b.data) return false;
    var top = Math.round(o.contentTopRatio * H);
    var bottom = Math.round(o.contentBottomRatio * H);
    var inset = Math.min(top, Math.max(2, Math.floor(H * 0.02)));
    var aTop = Math.max(0, H - ov + inset);
    var bTop = inset;
    var hh = Math.max(2, Math.min(ov - 2 * inset, H - aTop));
    if (hh < 8) return false;
    var r = znccRegion(a.data, b.data, W, aTop, bTop, hh, o);
    return isFinite(r.cost) && r.cost < o.znccAccept;
  }

  /**
   * 主检测函数：两级扫描。
   *
   * 为什么要两级：scanOverlap 的比较窗口是 [top, min(ov, bottom, bottom-(H-ov)))，
   * 非空要求 ov > top + (H - bottom)。默认 top=0.15H / bottom=0.85H 时，
   * 可检测的最小重叠是 0.30H，实测要 0.35H 才稳定 —— 也就是说
   * 「只滚了一点点」的两张截图根本测不出来，而且失败时会静默给出错误坐标
   * （layout 的 over 分支按固定 Btop 排布，错 ov 会直接吃掉一截内容）。
   *
   * 放宽到 top=0.06H / bottom=1.0H 可把下限降到 ~0.13H，但宽窗口单独使用
   * 会让低纹理/重复内容的图对产生 low=false 的静默假阳性。所以：
   *   stage 1：窄窗口，置信度足够就直接返回（绝大多数情况到这里就结束）
   *   stage 2：窄窗口低置信/失败时才用宽窗口，并要求 median < retryMedianGate
   * 都不满足则强制 lowConfidence，让 UI 提示用户手动核对，而不是静默出错。
   */
  function detectOverlap(a, b, opts, state) {
    var o = {};
    for (var k in DEFAULTS) o[k] = DEFAULTS[k];
    if (opts) for (var k2 in opts) o[k2] = opts[k2];

    // 先探固定 chrome，把 stage1 的窗口贴到真实内容区上。
    // 两侧各算各的：只测到顶栏就只收紧顶边，测到底栏才放开底边，
    // 免得「测到一点点边」就把窗口整个放开到图底（那正是假阳性的来源）。
    var chrome = null;
    var o1 = o;
    if (o.autoChrome) {
      var c = detectChrome(a, b, o);
      var H1 = a.height;
      if ((c.bottom - c.top) / H1 >= o.chromeMinContentRatio) {
        o1 = {};
        for (var kc in o) o1[kc] = o[kc];
        if (c.top > 0) o1.contentTopRatio = c.top / H1;
        if (c.bottom < H1) o1.contentBottomRatio = c.bottom / H1;
        chrome = c;
      }
    }

    // 重叠区必须真的落在内容区里。
    // 若算出的 ov 整段都在固定 chrome 带内，那「匹配」只是两条作者栏、
    // 两条标题栏互相看对眼，正文区毫无对应关系 —— 这是典型的静默假阳性。
    // 实测 8 张深色文章页截图：21 个静默假阳全部 contentRows < 0
    // （-14 ~ -142），而 7 条真实接缝最小 55 行，判别间隔 69 行，零误杀。
    var gate = function (r) {
      if (!chrome) return true;
      var rows = (chrome.bottom - a.height + r.overlap) - chrome.top;
      r.contentRows = rows;
      return rows > 0;
    };

    var r1 = detectOnce(a, b, o1, state);
    if (chrome) r1.chrome = chrome;
    if (r1.ok && !r1.lowConfidence && gate(r1)) return r1;
    if (!o.retryWide) return r1;

    var o2 = {};
    for (var k3 in o) o2[k3] = o[k3];
    o2.contentTopRatio = o.retryTopRatio;
    o2.contentBottomRatio = o.retryBottomRatio;

    var r2 = detectOnce(a, b, o2, state);
    // 宽窗口必须再过一道 ZNCC 复核才能采信。
    // 原因：宽窗口把下边界放到图底，平坦区（空白、纯色、广告白底）会形成
    // 「整段都一样」的伪峰，L1 分数和中位数都很低，看起来完全可信。
    // 实测两张图整体亮度不同时（A×0.75 / B×1.30），宽窗口会把真值 803
    // 报成 182 且 low=false —— 静默给错坐标是最坏的结果。
    // ZNCC 复核只要一次 region 计算，代价很小，但能把这类伪峰挡掉
    // （真值处 cost≈13，伪峰处 cost=85，判别力极强）。
    if (r2.ok && !r2.lowConfidence &&
        r2.median != null && r2.median < o.retryMedianGate &&
        (o.retryZncc ? verifyZncc(a, b, o2, r2.overlap) : true) && gate(r2)) {
      r2.stage = 2;
      r2.retried = true;
      return r2;
    }

    // 第三级：块级 ZNCC。前两级都是灰度 L1 差，遇到「两张图整体亮度/对比度不同」
    // 会同时失效（同一处内容，灰度值整体不同 → L1 差很大，但形状完全一致）。
    // ZNCC 先减均值再归一化，对线性亮度变换免疫。
    var r3 = null;
    if (o.retryZncc) {
      var o3 = {};
      for (var k4 in o2) o3[k4] = o2[k4];
      r3 = detectOnce(a, b, o3, state, 'zncc');
      if (r3.ok && !r3.lowConfidence &&
          r3.median != null && r3.median < o.znccMedianGate && gate(r3)) {
        r3.stage = 3;
        r3.retried = true;
        r3.metric = 'zncc';
        return r3;
      }
    }

    // 三级都没把握：返回「更可信」的那个，但强制标低置信。
    var cands = [r1, r2, r3].filter(function (x) { return x && x.ok && gate(x); });
    var pick = cands.length
      ? cands.reduce(function (m, x) { return x.score < m.score ? x : m; })
      : r1;
    if (!pick.ok || !gate(pick)) {
      // 全失败，保留窄窗口的失败原因（更保守，避免把「无重叠」误报成尺寸问题）
      var f = r1.ok ? failure('no_match') : r1;
      if (chrome) f.chrome = chrome;
      f.retried = true;
      return f;
    }
    pick.lowConfidence = true;
    pick.retried = true;
    pick.message = '多级扫描均未达到置信要求，建议手动核对重叠量';
    return pick;
  }

  /**
   * 布局：给定每张图的缩放高度与接缝参数，计算源区间与目标位置。
   * dims: [{ h: scaledHeight, th: thumbHeight }]
   * offsets: [{ overlap, cutBottom, cutTop, topChrome, dir, seamShift }]
   *
   * 单位统一为缩略图行（thumb 坐标系），这里按 scale 换算到当前输出坐标系。
   *
   * 接缝模型（v15 修正）：
   *   固定 chrome 带把每张截图分成三段：顶带 T（状态栏 + 可选 header）、
   *   内容带 C、底带 B（输入框 dock / 操作栏，可选）。
   *   相邻图在滚动的意义上满足：B 的第 y 行 ≡ A 的第 (H-ov+y) 行。
   *   因此接缝只能落在「两张图都有内容」的文档区间内：
   *       [d + Tb, H - Ca]        d = H - ov
   *   over（B 盖上）：接缝取区间上端 d+Tb，A 画到 d+Tb，B 从 Tb 开始
   *   under（A 盖上）：接缝取区间下端 H-Ca，A 画到内容底，B 从 ov-Ca 开始
   *
   * 旧实现 over 分支写的是 `Btop - Bbot`，把上图底栏高度从 B 的起点里也扣掉了，
   * 于是每个接缝都从 B 的状态栏/header 里开始画 —— 成品里每接一次就重复一条
   * 状态栏和导航头（8 组 44 张实测全部中招）。这里改为上面按内容区推导的公式。
   *
   * 若内容区没有真正重叠（ov < Tb + Ca，例如中间夹了一张别的页面），
   * 不再硬凑一个接缝：A 画到自己的内容底，B 从自己的内容顶接上，
   * 中间缺失的行本来就是两张截图都没拍到的内容。
   */
  function layout(dims, offsets, gap, opts) {
    var o = {};
    for (var k in DEFAULTS) o[k] = DEFAULTS[k];
    if (opts) for (var k2 in opts) o[k2] = opts[k2];
    var n = dims.length;
    var H = [], scale = [], Bbot = [], Btop = [], start = [], end = [];

    for (var i = 0; i < n; i++) {
      H[i] = Math.max(2, dims[i].h);
      scale[i] = H[i] / (dims[i].th || H[i]);
      var off = offsets[i] || {};
      // 只有「后面还有图覆盖它」的底栏才裁。最后一张的底栏要保留：
      // 长图末尾挂着输入框/表情栏才像一张真实的截图，裁掉反而像被切过。
      Bbot[i] = (i === n - 1) ? 0 : Math.max(0, (off.cutBottom || 0) * scale[i]);
      // 顶带（状态栏 + header）：优先手动 cutTop，其次会话分类 topChrome，
      // 最后退回经验比例。
      var top = off.cutTop != null ? off.cutTop
        : (off.topChrome != null ? off.topChrome : o.contentTopRatio * (dims[i].th || 0));
      Btop[i] = Math.max(0, top * scale[i]);
      start[i] = 0;
      end[i] = H[i] - Bbot[i];
    }

    for (var j = 1; j < n; j++) {
      var off2 = offsets[j] || {};
      var ov = clamp((off2.overlap || 0) * scale[j], 0, H[j - 1] - 1);
      var d = H[j - 1] - ov;
      var seam = (off2.seamShift || 0) * scale[j];
      var Tb = Btop[j];
      var Ca = Bbot[j - 1];
      var hasContentOverlap = (off2.dir === 'over')
        ? (d + Tb <= H[j - 1] - Ca)
        : (ov - Ca >= Tb);

      if (off2.dir === 'over') {
        if (hasContentOverlap) {
          // 下盖上：接缝在 B 的内容区上沿，重叠带用 B 的像素
          end[j - 1] = clamp(d + Tb + seam, 1, H[j - 1]);
          start[j] = clamp(Tb + seam, 0, H[j] - 1);
        } else {
          // 两张图的内容区没有重叠：A 到内容底，B 从内容顶直接接上。
          // 顶带是按静态 UI 测的，可能比真实内容首行低几行；直连时改用
          // entryTop（B 的第一行有纹理内容），避免把首行文字的上半截切掉。
          var entry = off2.entryTop != null ? off2.entryTop * scale[j] : Tb;
          end[j - 1] = clamp(H[j - 1] - Ca, 1, H[j - 1]);
          start[j] = clamp(entry, 0, H[j] - 1);
        }
      } else {
        if (hasContentOverlap) {
          // 上盖下：接缝在 A 的内容区下沿，重叠带用 A 的像素
          end[j - 1] = clamp(H[j - 1] - Ca + seam, 1, H[j - 1]);
          start[j] = clamp(ov - Ca + seam, 0, H[j] - 1);
        } else {
          var entry2 = off2.entryTop != null ? off2.entryTop * scale[j] : Tb;
          end[j - 1] = clamp(H[j - 1] - Ca, 1, H[j - 1]);
          start[j] = clamp(entry2, 0, H[j] - 1);
        }
      }
      end[j] = H[j] - Bbot[j];
    }

    var rows = [], y = 0;
    for (var m = 0; m < n; m++) {
      var s = clamp(start[m], 0, H[m] - 1);
      var e = clamp(Math.max(s + 1, end[m]), s + 1, H[m]);
      var drawH = e - s;
      rows.push({ y: y, srcY: s, srcH: drawH, drawH: drawH, scale: scale[m] });
      y += drawH;
      if (m < n - 1) y += gap || 0;
    }
    return { width: dims[0] ? dims[0].w || 0 : 0, height: Math.max(1, Math.round(y)), rows: rows };
  }

  return {
    DEFAULTS: DEFAULTS,
    toGray: toGray,
    regionDiff: regionDiff,
    scoreRegion: scoreRegion,
    znccRegion: znccRegion,
    detectChrome: detectChrome,
    chromeProfile: chromeProfile,
    refineSeams: refineSeams,
    entryRow: entryRow,
    detectOverlap: detectOverlap,
    layout: layout,
    median: median
  };
})();
export default Core;

# long-stitch：可拷贝的浏览器长图拼接模块

零运行时依赖、标准 ESM，无 window.Core 全局变量；导入时不访问 DOM，可被 Astro SSR / Vite 安全导入。图片解码和导出只能在浏览器客户端调用。保留原项目 MIT 许可证。

## 接入 scroll-shot-work

在本仓库根目录执行以下命令（仅复制，不安装依赖）：

```sh
mkdir -p /Users/yong.yuan/Documents/github/scroll-shot-work/src/lib
cp -R modules/long-stitch /Users/yong.yuan/Documents/github/scroll-shot-work/src/lib/
# 可选：增加可直接使用的 /stitch 页面；若已有同名页面，请先合并
cp modules/long-stitch/examples/stitch.astro /Users/yong.yuan/Documents/github/scroll-shot-work/src/pages/stitch.astro
```

运行目标项目的 `pnpm dev`，打开 `/stitch`。示例是独立基础页面，可替换成现有 Layout、导航和多语言文案。无需复制原项目 app.js、i18n.js、样式或 Service Worker。

## 最小调用

```js
import { stitch } from './long-stitch/index.mjs';
const result = await stitch(fileInput.files, {
  width: 1206, format: 'jpeg', quality: 0.95,
  maxBytes: 5 * 1024 * 1024, // 0 = 不限制
  onProgress: ({ stage, completed, total }) => console.log(stage, completed, total),
});
const url = URL.createObjectURL(result.blob);
preview.src = url;
// 替换结果或卸载组件时调用 URL.revokeObjectURL(url)
```

默认保持输入顺序，避免上传文件的修改时间打乱用户指定顺序。`sort: 'auto'` 可启用原项目的修改时间 → 文件名数字 → 自然排序；`sortFiles(files)` 可用于先展示顺序再处理。支持单张图片。

## 分阶段调用与手动调整

```js
import { preprocess, analyze, render } from './long-stitch/index.mjs';
const controller = new AbortController();
const options = { signal: controller.signal };
const images = await preprocess(files, options);
const analysis = await analyze(images, options);
// 第 i 张与前一张的接缝属于 analysis.items[i]，i >= 1
analysis.items[1].offs.overlap = 600;
analysis.items[1].offs.dir = 'over'; // 下盖上；'under' 为上盖下
const result = await render(analysis, { ...options, format: 'png' });
// controller.abort(); 可以在阶段边界取消，单次同步算法扫描不能中途打断
```

所有 `offs` 高度均为 **720px 宽度坐标系**，不是原图像素，也不是 480px 检测图像素。原图中的高度换算：`原图高度值 * 720 / 原图宽度`。`overlap`、`cutBottom`、`cutTop`、`topChrome`、`entryTop`、`seamShift` 采用相同单位。`thumb` 仅存坐标高度，不持有预览画布。

`preprocess` 缓存灰度，可复用来排序、重新检测；`analyze` 创建新结果，不修改输入，调用它会重新计算全部接缝。手动调整后直接 `render`，不要再次 `analyze`。`algo` 保存原始 overlap、cutBottom、dir、seamShift。`createLayout` 可单独获得渲染裁剪坐标。

## 选项与结果

| 选项 | 默认值 | 含义 |
| --- | --- | --- |
| sort | input | 保留输入顺序，auto 启用自动排序 |
| detectWidth | 480 | 灰度检测宽度，64–1920；建议保持默认，算法阈值按 480 调优 |
| width | 首图宽度 | 输出宽度，1–32767 |
| format / quality | png / 0.95 | PNG 无损；JPEG 质量 0–1 |
| gap | 0 | 指定输出宽度下的图片间隔像素 |
| maxBytes | 0 | 目标大小；JPEG 先降质量到 0.5，再缩宽；PNG 只缩宽 |
| maxCanvasPixels | 16777216 | 内存保护上限；设备分配失败时继续缩宽 |
| signal | 无 | AbortSignal |
| onProgress | 无 | `{ stage, completed, total }`，阶段分别报告进度；重试渲染会重新计数 |

结果包含 `blob`、实际 `width/height`、`requestedWidth`、`quality`、`scaled`、`limitExceeded`。`stitch` 额外返回 `analysis`，含 `items` 和会话 `profile`。尺寸/大小达不到目标时必须展示 `scaled` / `limitExceeded`，大小限制是尽力满足，不保证任意极小上限。

`items[i].lowConfidence` 表示接缝需人工确认；`noOverlap` 表示复核判定无重叠，使用直连。建议始终预览成品，算法不能恢复截图未覆盖的内容。坏图会让整个调用报错并附带文件位置，不会默默跳过。

## 边界与资源

- 面向同一页面、相同屏幕比例、从上往下的滚动截图。归一化后宽高必须一致，不同尺寸比例会明确报错；不提供横向拼接、跨设备透视配准或自动内容排序。
- 自动流程沿用原项目：解码 → 白底透明合成 → 480px 灰度 → 逐对检测 → 底栏检测 → 会话分类 → 接缝复核 → 布局 → 逐张原图渲染 → 编码。透明图的白底处理确保检测和导出一致。
- 优先 createImageBitmap，失败时回退浏览器 Image 解码。是否支持 HEIC 等格式取决于浏览器。
- 解码位图和临时画布在 finally 中释放。模块不创建持久 object URL；调用方负责预览 URL 的释放。释放 analysis / images 的引用即可让灰度数据回收。
- 不上传文件、不依赖服务端；同步匹配在主线程执行，每对之间让出任务队列，尚未搬到 Worker。
- core.mjs 来自原 core.js，仅变换模块包装。源仓库更新算法后运行 `node scripts/sync-stitch-core.js`；CI/检查可加 `--check`。pipeline.mjs 的编排从 app.js 提取，未来编排变化需同步审核。

## 文件

`index.mjs` 浏览器预处理与导出；`pipeline.mjs` 无 DOM 检测编排；`core.mjs` 原始算法；`shared.mjs` 公共辅助；`index.d.mts` 类型声明；`examples/stitch.astro` 接入示例。整个目录可独立拷贝，无外部相对路径依赖。

## 源仓库验证

```sh
npm install
npm test                             # 算法、DOM 和模块一致性回归
node scripts/sync-stitch-core.js --check
node scripts/check-refs.js
# 可选，真实 Chrome 验证（仅测试依赖，不是模块运行时依赖）
npm install --prefix /tmp/long-stitch-validation playwright
NODE_PATH=/tmp/long-stitch-validation/node_modules node scripts/test-stitch-browser.js
```

浏览器测试默认使用 macOS 已安装的 Chrome；其他环境通过 `CHROME_PATH` 指定浏览器可执行文件，或使用 Playwright 安装的 Chromium。覆盖逐像素接缝校验、预处理、PNG/JPEG、透明图、解码回退、取消、尺寸不一致、画布缩小和无法满足的文件大小上限。

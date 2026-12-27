import { site } from '../home/shared';
import { macAlternates, macDownloadUrl, type MacLandingData } from './en';

export const zhMacPage: MacLandingData = {
	localeKey: 'zh',
	lang: 'zh-CN',
	ogLocale: 'zh_CN',
	canonical: `${site.url}zh/scrollshot-mac/`,
	homeHref: '/zh/',
	downloadUrl: macDownloadUrl,
	lastModified: '2026-12-27',
	alternateLinks: macAlternates,
	navInstallLabel: '免费下载',
	meta: {
		title: 'ScrollShot Mac 版：免费 Mac 长截图、滚动截图、标注与录屏工具',
		description:
			'ScrollShot for Mac 是永久免费的苹果电脑长截图与截屏标注工具，支持最高 30,000 像素滚动长截图（覆盖网页、微信、飞书、PDF 等任意窗口），内置 19+ 标注工具、离线 OCR 截屏翻译、隐私一键打码与录屏剪辑。支持 macOS 12.3+（M 系列与 Intel 通用），无需账号与激活码。',
		keywords: [
			'Mac 长截图',
			'Mac 滚动截图',
			'苹果电脑长截图',
			'Mac 免费长截图软件',
			'MacBook 长截图',
			'Mac 微信长截图',
			'CleanShot X 免费平替',
			'Mac 截图翻译 OCR',
			'Mac 截图打码',
			'Mac 录屏软件免费',
		],
		image: `${site.url}mac/zh-Hans/01-hero.webp`,
		imageAlt: 'ScrollShot Mac 版原生截屏与 19+ 标注工作台界面',
	},
	navLinks: [
		{ href: '#scroll-capture', label: '滚动长截图' },
		{ href: '#beautify', label: '截图美化' },
		{ href: '#privacy', label: '隐私与翻译' },
		{ href: '#recording', label: '录屏剪辑' },
		{ href: '#compare', label: '软件对比' },
		{ href: '#faq', label: '常见问题' },
		{ href: '/zh/', label: 'iPhone 版' },
		{ href: '/stitch/', label: '在线拼长图' },
	],
	hero: {
		badge: 'ScrollShot Mac 版 · 永久免费无水印',
		title: 'Mac 免费长截图与标注工作台，永久免费',
		subtitle:
			'最高支持 30,000 像素滚动长截图（网页、微信、飞书、钉钉、PDF 均可），内置 19+ 原生标注工具、离线 OCR 截屏翻译、隐私一键打码与录屏剪辑——无需登录账号，无需激活码，无试用期限制。',
		primaryCta: '免费下载 Mac 版',
		secondaryCta: '查看全部功能',
		secondaryHref: '#scroll-capture',
		trustAria: 'ScrollShot Mac 版核心优势',
		trustItems: [
			{ label: '永久免费无水印', accent: true },
			{ label: 'macOS 12.3+（M 系列 & Intel 通用）' },
			{ label: '100% 本地离线处理' },
			{ label: '无需账号与激活码' },
		],
		image: '/mac/zh-Hans/01-hero.webp',
		imageAlt: 'ScrollShot Mac 版展示 19+ 原生标注工具、放大镜、尺寸测量、序号气泡与马赛克打码',
	},
	quickStart: {
		aria: '三步快速上手',
		kicker: '1 分钟内完成第一张 Mac 长截图',
		steps: [
			{
				number: '01',
				title: '拖入「应用程序」',
				text: '下载并打开 ScrollShot.dmg，拖进应用程序即可使用。Universal 通用包原生支持 Apple Silicon（M1–M4）与 Intel Mac，无需注册账号。',
			},
			{
				number: '02',
				title: '授予「屏幕录制」权限',
				text: '首次打开在系统设置中勾选一次屏幕录制权限，仅用于本机读取窗口画面并完成长图拼接，绝不上传服务器。',
			},
			{
				number: '03',
				title: '框选滚动，标注并导出',
				text: '框选任意可滚动区域，开启自动滚动或手动匀速滚动，右侧实时预览长图，完成后直接标注、打码或导出高清 PNG。',
			},
		],
	},
	showcases: [
		{
			id: 'scroll-capture',
			index: '01',
			kicker: '滚动长截图',
			kickerTone: 'mint',
			title: '不止截取浏览器网页——微信、飞书、PDF、代码窗口都能滚',
			description:
				'macOS 系统自带截图（Cmd+Shift+4）不支持长截图，浏览器插件又只能截网页。ScrollShot 原生支持 Mac 上任意可滚动窗口，边滚动边实时拼接，无缝输出整页长图。',
			chips: ['最长 30,000 像素', '自动 / 手动滚动', '实时侧边拼接预览'],
			image: '/mac/zh-Hans/02-split-landscape.webp',
			imageAlt: 'ScrollShot Mac 版截取长网页时的实时滚动拼接与右侧预览界面',
			surface: 'default',
			specs: [
				{
					title: 'Apple Vision 精准对齐',
					text: '借助 macOS 原生视觉引擎逐帧匹配重叠像素，大幅减少长图接缝错位与文字重影。',
				},
				{
					title: '覆盖国内高频办公场景',
					text: '微信/企业微信聊天记录、飞书/钉钉文档、预览里的长 PDF、浏览器长网页和 IDE 代码都能截。',
				},
				{
					title: '截完即编辑，无需切软件',
					text: '长图生成后直接进入内置编辑器，顺手完成箭头标注、序号说明、打码和一键复制粘贴。',
				},
			],
		},
		{
			id: 'beautify',
			index: '02',
			kicker: '截图美化',
			kickerTone: 'gold',
			title: '一键套用渐变背景、圆角与阴影，发小红书和文档更体面',
			description:
				'无需打开 Figma 或付费美化工具。选中截图或长图后一键添加精选渐变/纯色底图、圆角留白与自适应柔光阴影，轻松输出适合公众号、小红书、产品更新日志与即刻的高质感配图。',
			chips: ['精选渐变与纯色底图', '自定义圆角与留白', '柔和立体阴影', '16:10 与社媒比例'],
			image: '/mac/zh-Hans/03-device-top.webp',
			imageAlt: 'ScrollShot Mac 版截图美化工具栏，支持渐变背景、圆角 24px、阴影 80% 与 16:10 比例',
			surface: 'spotlight',
		},
		{
			id: 'privacy',
			index: '03',
			kicker: '离线 OCR 翻译与隐私脱敏',
			kickerTone: 'mint',
			title: '本地离线 OCR 截屏翻译，敏感信息一键自动打码',
			description:
				'全程运行在你的 Mac 本地。看英文文档、海外 SaaS 后台或报错弹窗时随手框选原位翻译；发客户工单或社群截图前一键自动遮挡隐私信息，不经过任何第三方云端。',
			chips: ['30+ 语言 OCR 原位翻译', '自动识别隐私与人脸打码', '断网也能离线用'],
			image: '/mac/zh-Hans/04-two-devices.webp',
			imageAlt: 'ScrollShot Mac 版离线 OCR 原位翻译叠加效果与一键自动遮挡隐私信息界面',
			surface: 'default',
			splitCards: [
				{
					tone: 'mint',
					title: '30+ 语言离线 OCR 与原位翻译',
					text: '框选屏幕任意文字即可快速提取复制，或直接在原图位置覆盖译文，看英文论文、代码文档和外文软件零切换成本。',
				},
				{
					tone: 'orange',
					title: '隐私信息一键自动遮挡（马赛克 / 高斯模糊）',
					text: '自动识别截图中的邮箱、手机号、API Key 与人脸并一键打码，发朋友圈、小红书或技术群再也不用手动一点点涂抹。',
				},
			],
		},
		{
			id: 'recording',
			index: '04',
			kicker: '录屏与剪辑',
			kickerTone: 'gold',
			title: '录屏、自动缩放与时间轴剪辑，一个免费 App 全部搞定',
			description:
				'静态长图讲不清交互流程时，无需另装录屏和剪辑软件。直接在 ScrollShot 里录制 Mac 屏幕，搭配美化背景、自动缩放聚焦、片段裁剪和字幕条，快速导出 MP4 或 GIF。',
			chips: ['MP4 / GIF 导出', '自动缩放聚焦', '时间轴裁剪与标题', '自定义背景与圆角'],
			image: '/mac/zh-Hans/05-split-landscape.webp',
			imageAlt: 'ScrollShot Mac 版原生录屏与剪辑工作室，支持背景美化、自动缩放和时间轴裁剪',
			surface: 'default',
			specs: [
				{
					title: '录屏自带美化与自动缩放',
					text: '为录屏套上渐变背景、圆角留白与自动缩放镜头，演示产品操作和 Bug 复现清晰直观。',
				},
				{
					title: '轻量时间轴随手剪辑',
					text: '录完直接删掉多余停顿、加一段标题说明即可导出，省去启动大型视频剪辑软件的等待。',
				},
				{
					title: '原生低占用，M 系列与 Intel 通用',
					text: '纯原生 macOS 应用，兼容 macOS 12.3 及以上系统，在老款 Intel Mac 与新款 M4 上均流畅运行。',
				},
			],
		},
	],
	comparison: {
		kicker: '横向对比',
		title: '把 3 款付费 Mac 效率软件，浓缩成 1 个永久免费原生工具',
		description:
			'很多 Mac 用户不得不把 Snipaste、浏览器插件、CleanShot X 或 iShot 混着用。ScrollShot 一次免费提供从滚动长截图到翻译打码和录屏剪辑的完整工作流。',
		capabilityHeader: '核心能力',
		highlightBadge: '永久免费',
		columns: ['ScrollShot Mac 版', 'CleanShot X', 'Snipaste', 'iShot / Xnip', 'Shottr'],
		rows: [
			{
				label: '价格与授权',
				values: ['永久免费无水印', '$29/年 订阅制', '免费（专业版付费）', '长截图/高级功能付费', '免费（去提示 $12）'],
			},
			{
				label: '滚动长截图（任意 App）',
				values: ['支持，最长 30,000px', '支持', '不支持滚动截图', '付费版支持', '仅手动滚动'],
			},
			{
				label: '原生标注工具',
				values: ['19+ 标注工具全免费', '丰富', '基础标注 + 贴图', '丰富', '基础标注'],
			},
			{
				label: '离线 OCR + 原位翻译',
				values: ['OCR + 30+ 语言翻译', '不支持翻译', '仅专业版 OCR', '仅 OCR / 部分付费', '仅 OCR，无翻译'],
			},
			{
				label: '自动隐私打码（PII/人脸）',
				values: ['一键自动识别打码', '仅手动模糊', '仅手动马赛克', '仅手动打码', '仅手动马赛克'],
			},
			{
				label: '截图美化 + 录屏剪辑',
				values: ['全部内置免费', '支持（付费）', '不支持', '部分功能付费', '不支持'],
			},
		],
	},
	faqHeading: {
		kicker: '常见问题',
		title: '下载前你可能最想确认的 8 个问题',
	},
	faqs: [
		[
			'Mac 怎么截长图？和系统自带 Cmd+Shift+4 有什么区别？',
			'macOS 系统自带的 Cmd+Shift+4 和「截屏」App 只能截取当前可见区域，无法滚动截长图。ScrollShot for Mac 可以框选任意可滚动窗口并自动拼接成一张最高 30,000 像素的完整高清长图。',
			'/zh/blog/how-to-take-long-scrolling-screenshot-on-mac/',
			'查看 2026 Mac 长截图完整教程',
		],
		[
			'ScrollShot Mac 版真的永久免费、没有水印吗？',
			'是的。ScrollShot Mac 版永久免费下载和使用，导出图片和视频均无水印，没有试用期限制，无需注册登录账号，也无需激活码。',
		],
		[
			'支持 Mac 微信聊天记录、飞书、钉钉和 PDF 长截图吗？',
			'支持。ScrollShot 不局限于浏览器网页，只要是 Mac 上可滚动的窗口——包括微信/企业微信聊天窗口、飞书与钉钉文档、系统「预览」打开的 PDF 以及 VS Code/Xcode 等开发工具——都可以滚动截取长图。',
		],
		[
			'支持 Apple Silicon（M1/M2/M3/M4）和 Intel 芯片吗？最低系统版本是多少？',
			'完全支持。ScrollShot.dmg 是 Universal 通用二进制安装包，同时原生包含 Apple Silicon（arm64）与 Intel（x86_64）架构，支持 macOS 12.3 及以上所有系统版本。',
		],
		[
			'为什么首次使用需要授予「屏幕录制」权限？截图会上传云端吗？',
			'macOS 规定任何第三方截图工具都必须获得「屏幕录制」权限才能读取窗口像素。ScrollShot 的长图拼接、OCR 识别、翻译、隐私打码和录屏剪辑均在你的 Mac 本地完成，不会把截图或文字上传到服务器。',
		],
		[
			'截长图时出现重复的顶部导航栏或悬浮条怎么办？',
			'当网页或 App 存在固定不动的顶栏/底栏（Sticky Header）时，滚动过程中它会被重复拍入画面。建议框选滚动区域时避开固定工具栏，或先关闭悬浮聊天窗与横幅，即可获得干净无重影的接缝。',
		],
		[
			'和 CleanShot X、Snipaste、iShot 相比有什么优势？',
			'Snipaste 免费版不支持滚动长截图，CleanShot X 需每年 $29 订阅，iShot/Xnip 的长截图等进阶能力多需付费解锁；而 ScrollShot Mac 版把滚动长截图、19+ 标注、截图美化、30+ 语言离线翻译、自动隐私打码和录屏剪辑全部集成在一个永久免费的原生 App 中。',
		],
		[
			'ScrollShot Mac 版和 iPhone 版有什么区别？',
			'ScrollShot Mac 版是面向 macOS 12.3+ 的永久免费桌面端截屏、长截图、OCR 翻译与录屏工具；ScrollShot iPhone 版则专注于 iOS 端录屏自动拼长图与多张照片手动拼接。',
			'/zh/',
			'查看 ScrollShot iPhone 版',
		],
	],
	finalCta: {
		aria: '下载 ScrollShot Mac 版',
		kicker: '永久免费 · macOS 12.3+ 通用版',
		title: '现在就升级你的 Mac 长截图体验',
		description: '下载 ScrollShot.dmg —— 原生支持 M 系列与 Intel，无需登录账号，装好即用。',
		buttonLabel: '免费下载 Mac 版',
	},
	crossPlatformAria: 'ScrollShot 其他平台入口',
	crossPlatform: [
		{
			kicker: 'iOS 客户端',
			title: '手机上也需要拼聊天记录长图？',
			text: 'iPhone 录屏滚动一次自动生成完整长图，也支持手动按序拼接，全程本地处理。',
			cta: '查看 ScrollShot iPhone 版',
			href: '/zh/',
		},
		{
			kicker: '浏览器在线工具',
			title: '只想在浏览器里临时拼几张截图？',
			text: '无需安装任何软件，在浏览器本地自动识别重叠区域并导出高清 PNG / JPG。',
			cta: '打开在线拼长图工具',
			href: '/stitch/',
		},
	],
	schema: {
		appName: 'ScrollShot Mac 版',
		operatingSystem: 'macOS 12.3 及以上（Apple Silicon M 系列与 Intel 通用）',
		priceCurrency: 'CNY',
		featureList: [
			'最高 30,000 像素滚动长截图，支持任意 Mac 窗口',
			'19+ 原生截图标注工具',
			'一键渐变背景、圆角与阴影截图美化',
			'离线 Apple Vision OCR 与 30+ 语言原位翻译',
			'自动识别邮箱、手机号、API Key 与人脸一键打码',
			'原生录屏、自动缩放与时间轴剪辑导出 MP4/GIF',
		],
	},
};

import { site } from '../home/shared';

export const macDownloadUrl = 'https://mac.scrollshot.work/ScrollShot.dmg';

export const macAlternates = [
	{ lang: 'en', href: `${site.url}scrollshot-mac/` },
	{ lang: 'zh-CN', href: `${site.url}zh/scrollshot-mac/` },
	{ lang: 'x-default', href: `${site.url}scrollshot-mac/` },
];

export interface MacFeatureShowcase {
	id: string;
	index: string;
	kicker: string;
	kickerTone: 'mint' | 'gold' | 'orange';
	title: string;
	description: string;
	chips: string[];
	image: string;
	imageAlt: string;
	surface?: 'default' | 'spotlight';
	specs?: Array<{ title: string; text: string }>;
	splitCards?: Array<{ tone: 'mint' | 'orange'; title: string; text: string }>;
}

export interface MacLandingData {
	localeKey: 'en' | 'zh';
	lang: string;
	ogLocale: string;
	canonical: string;
	homeHref: string;
	downloadUrl: string;
	lastModified: string;
	alternateLinks: Array<{ lang: string; href: string }>;
	navInstallLabel: string;
	meta: {
		title: string;
		description: string;
		keywords: string[];
		image: string;
		imageAlt: string;
	};
	navLinks: Array<{ href: string; label: string }>;
	hero: {
		badge: string;
		title: string;
		subtitle: string;
		primaryCta: string;
		secondaryCta: string;
		secondaryHref: string;
		trustAria: string;
		trustItems: Array<{ label: string; accent?: boolean }>;
		image: string;
		imageAlt: string;
	};
	quickStart: {
		aria: string;
		kicker: string;
		steps: Array<{ number: string; title: string; text: string }>;
	};
	showcases: MacFeatureShowcase[];
	comparison: {
		kicker: string;
		title: string;
		description: string;
		capabilityHeader: string;
		highlightBadge: string;
		columns: string[];
		rows: Array<{ label: string; values: string[] }>;
	};
	faqHeading: {
		kicker: string;
		title: string;
	};
	faqs: ReadonlyArray<readonly string[]>;
	finalCta: {
		aria: string;
		kicker: string;
		title: string;
		description: string;
		buttonLabel: string;
	};
	crossPlatformAria: string;
	crossPlatform: Array<{
		kicker: string;
		title: string;
		text: string;
		cta: string;
		href: string;
	}>;
	schema: {
		appName: string;
		operatingSystem: string;
		priceCurrency: string;
		featureList: string[];
	};
}

export const enMacPage: MacLandingData = {
	localeKey: 'en',
	lang: 'en',
	ogLocale: 'en_US',
	canonical: `${site.url}scrollshot-mac/`,
	homeHref: '/',
	downloadUrl: macDownloadUrl,
	lastModified: '2026-12-26',
	alternateLinks: macAlternates,
	navInstallLabel: 'Download Free',
	meta: {
		title: 'ScrollShot for Mac — Free Scrolling Screenshot, OCR & Screen Recorder',
		description:
			'Capture scrolling screenshots up to 30,000px on macOS, annotate with 19+ native tools, OCR & translate to 30+ languages, auto-redact PII, and record video. Free forever for macOS 12.3+ (Apple Silicon & Intel).',
		keywords: [],
		image: `${site.url}mac/en/01-hero.webp`,
		imageAlt: 'ScrollShot for Mac native screenshot capture and annotation studio',
	},
	navLinks: [
		{ href: '#scroll-capture', label: 'Scroll Capture' },
		{ href: '#beautify', label: 'Beautify' },
		{ href: '#privacy', label: 'Privacy & OCR' },
		{ href: '#recording', label: 'Recording' },
		{ href: '#compare', label: 'Compare' },
		{ href: '#faq', label: 'FAQ' },
		{ href: '/', label: 'iPhone App' },
		{ href: '/stitch/', label: 'Online Stitcher' },
	],
	hero: {
		badge: 'ScrollShot for Mac · Free Forever',
		title: 'The native Mac screenshot studio. Free forever.',
		subtitle:
			'Capture scrolling pages up to 30,000px, annotate with 19+ native tools, OCR & translate on screen, auto-redact sensitive info, and record video — no account, no license key, no trial limits.',
		primaryCta: 'Download Free for Mac',
		secondaryCta: 'Explore features',
		secondaryHref: '#scroll-capture',
		trustAria: 'ScrollShot for Mac highlights',
		trustItems: [
			{ label: 'Free Forever', accent: true },
			{ label: 'macOS 12.3+ Universal (Apple Silicon & Intel)' },
			{ label: '100% On-Device' },
			{ label: 'No Account · No License Key' },
		],
		image: '/mac/en/01-hero.webp',
		imageAlt: 'ScrollShot for Mac showing 19+ native annotation tools, loupe magnifier, measurements, and pixelate blur',
	},
	quickStart: {
		aria: 'Quick start steps',
		kicker: 'First export in under a minute',
		steps: [
			{
				number: '01',
				title: 'Drag to Applications',
				text: 'Open ScrollShot.dmg and drag to Applications. Universal binary for Apple Silicon & Intel — no account or license key.',
			},
			{
				number: '02',
				title: 'Allow Screen Recording',
				text: 'Toggle Screen Recording once in System Settings so ScrollShot can capture and stitch windows locally on your Mac.',
			},
			{
				number: '03',
				title: 'Scroll, annotate & export',
				text: 'Select any scrollable area, scroll steadily with live preview, mark up or redact in place, then copy or export PNG.',
			},
		],
	},
	showcases: [
		{
			id: 'scroll-capture',
			index: '01',
			kicker: 'Scroll Capture',
			kickerTone: 'mint',
			title: 'Capture any scrollable window — far beyond your browser',
			description:
				'macOS has no built-in scrolling screenshot. ScrollShot stitches full webpages, Slack threads, PDF documents, Finder lists, and IDE panes live as you scroll.',
			chips: ['Up to 30,000px tall', 'Auto & Manual Scroll', 'Live Side Preview'],
			image: '/mac/en/02-split-landscape.webp',
			imageAlt: 'ScrollShot for Mac capturing a long webpage with real-time live stitch preview and auto-scroll controls',
			surface: 'default',
			specs: [
				{
					title: 'Apple Vision matching',
					text: 'Detects pixel-level overlaps in real time to avoid duplicate lines and misaligned seams.',
				},
				{
					title: 'Works in any Mac app',
					text: 'Not limited to Chrome — works across Slack, Notion, Preview PDFs, Linear, and native macOS apps.',
				},
				{
					title: 'Straight into the editor',
					text: 'No exporting to a second app. Your stitched image opens immediately for annotation, OCR, or framing.',
				},
			],
		},
		{
			id: 'beautify',
			index: '02',
			kicker: 'Beautify & Frame',
			kickerTone: 'gold',
			title: 'Turn raw captures into launch-ready visuals in one click',
			description:
				'Wrap any screenshot or long capture in curated gradients, solid fills, balanced corner radii, and adaptive shadows — ready for changelogs, docs, or X.',
			chips: ['Gradient & Solid Backgrounds', 'Custom Corner Radius', 'Adaptive Soft Shadow', '16:10 & Social Ratios'],
			image: '/mac/en/03-device-top.webp',
			imageAlt: 'ScrollShot for Mac Beautify toolbar with gradient framing, corner radius, shadow controls, and 16:10 aspect ratio',
			surface: 'spotlight',
		},
		{
			id: 'privacy',
			index: '03',
			kicker: 'Privacy & On-Device Vision',
			kickerTone: 'mint',
			title: 'Translate text on screen and auto-redact secrets locally',
			description:
				'Built on Apple Vision right on your Mac. Extract or translate foreign UI text in place, and wipe private data before sharing a screenshot with teammates or clients.',
			chips: ['30+ Languages OCR & Translate', 'Auto-Redact PII & Faces', 'Works Offline'],
			image: '/mac/en/04-two-devices.webp',
			imageAlt: 'ScrollShot for Mac showing on-device OCR translation overlay and one-click automatic PII redaction',
			surface: 'default',
			splitCards: [
				{
					tone: 'mint',
					title: 'In-place OCR & 30+ Language Translation',
					text: 'Select any region to copy text or overlay a live translation directly on the capture — powered locally on macOS with zero cloud upload.',
				},
				{
					tone: 'orange',
					title: 'One-Click Auto-Redact PII',
					text: 'Automatically detects and pixelates or blurs email addresses, phone numbers, API keys, and faces so sensitive details never leak into bug reports.',
				},
			],
		},
		{
			id: 'recording',
			index: '04',
			kicker: 'Recording Studio',
			kickerTone: 'gold',
			title: 'Record, auto-zoom, and trim without leaving ScrollShot',
			description:
				'When a still image is not enough, record your screen natively with framed backgrounds, automatic cursor zoom, timeline cuts, and titles — then export MP4 or GIF.',
			chips: ['MP4 & GIF Export', 'Auto Zoom', 'Timeline Cut & Titles', 'Framed Backgrounds'],
			image: '/mac/en/05-split-landscape.webp',
			imageAlt: 'ScrollShot for Mac native Recording Studio with background picker, auto zoom, and timeline cut editor',
			surface: 'default',
			specs: [
				{
					title: 'Auto Zoom & Framing',
					text: 'Highlight key clicks automatically and wrap recordings in clean padding, rounded corners, and gradients.',
				},
				{
					title: 'Fast timeline trimming',
					text: 'Cut pauses, drop in quick titles, and adjust playback without waiting for heavy video editors to launch.',
				},
				{
					title: 'Quietly native performance',
					text: 'Lightweight Universal binary built for macOS 12.3+ on both Apple Silicon and Intel Macs.',
				},
			],
		},
	],
	comparison: {
		kicker: 'Compare',
		title: 'Replace three paid Mac utilities with one free native app',
		description:
			'Most Mac screenshot workflows force you to combine a browser extension, a paid annotator, and a separate screen recorder. ScrollShot ships the full pipeline for free.',
		capabilityHeader: 'Capability',
		highlightBadge: 'Free Forever',
		columns: ['ScrollShot for Mac', 'CleanShot X', 'Shottr', 'Xnapper', 'GoFullPage'],
		rows: [
			{
				label: 'Price',
				values: ['Free Forever', '$29/yr', 'Free ($12 to remove prompts)', '$24 one-time', 'Free / Paid tier'],
			},
			{
				label: 'Scrolling capture (any Mac app)',
				values: ['Up to 30,000px', 'Yes', 'Manual scroll', 'Yes', 'Browser only'],
			},
			{
				label: '19+ native annotation tools',
				values: ['Included', 'Included', 'Basic', 'Included', 'Crop only'],
			},
			{
				label: 'OCR + 30+ language translate',
				values: ['In-place', 'No', 'OCR only', 'No', 'No'],
			},
			{
				label: 'Auto-redact PII & faces',
				values: ['Automatic', 'Manual blur', 'No', 'Basic blur', 'No'],
			},
			{
				label: 'Beautify + Video studio',
				values: ['Built-in', 'Separate', 'No', 'Images only', 'No'],
			},
		],
	},
	faqHeading: {
		kicker: 'FAQ',
		title: 'Questions before you download',
	},
	faqs: [
		[
			'Is ScrollShot for Mac really free forever?',
			'Yes. ScrollShot for Mac is completely free to download and use with no trial period, no watermark, no account registration, and no license key required.',
		],
		[
			'Which macOS versions and Macs are supported?',
			'ScrollShot for Mac requires macOS 12.3 or later and ships as a Universal binary supporting both Apple Silicon (arm64) and Intel (x86_64) Macs.',
		],
		[
			'Does scrolling capture work outside web browsers?',
			'Yes. Unlike browser-only extensions, ScrollShot captures any scrollable window on your Mac — including Slack threads, Preview PDFs, Notion docs, Finder lists, and IDEs — up to 30,000px tall.',
		],
		[
			'Why does macOS ask for Screen Recording permission?',
			'macOS requires Screen Recording permission for any native app to read pixels from other windows. ScrollShot uses it strictly to capture, stitch, OCR, and record locally on your device.',
		],
		[
			'Are my screenshots, OCR text, or recordings uploaded to a server?',
			'No. Capture, Apple Vision stitching, OCR, translation, PII redaction, and video editing are designed to run on your Mac without uploading your content to external servers.',
		],
		[
			'Why do some scrolling pages show duplicate sticky headers?',
			'Pages with fixed navigation bars or floating chat widgets stay pinned while content scrolls beneath them. Exclude fixed toolbars from your selection box or close floating banners before scrolling for the cleanest seam.',
		],
		[
			'How is ScrollShot for Mac different from ScrollShot for iPhone?',
			'ScrollShot for Mac is a permanently free desktop capture, annotation, OCR, and recording studio for macOS 12.3+. ScrollShot for iPhone focuses on mobile screen-recording stitching and manual photo stitching on iOS.',
			'/',
			'Explore ScrollShot for iPhone',
		],
	],
	finalCta: {
		aria: 'Download ScrollShot for Mac',
		kicker: 'Free Forever · macOS 12.3+ Universal',
		title: 'Ready for cleaner long screenshots on Mac?',
		description: 'Download ScrollShot.dmg — Apple Silicon & Intel, zero account setup.',
		buttonLabel: 'Download Free for Mac',
	},
	crossPlatformAria: 'Other ScrollShot platforms',
	crossPlatform: [
		{
			kicker: 'iOS App',
			title: 'Need long screenshots on iPhone?',
			text: 'Record one scroll or stitch photos manually on iPhone — processed on-device.',
			cta: 'View ScrollShot for iPhone',
			href: '/',
		},
		{
			kicker: 'Browser Tool',
			title: 'Just want to stitch screenshots online?',
			text: 'Combine overlapping screenshots directly in your browser with zero install.',
			cta: 'Open Online Stitcher',
			href: '/stitch/',
		},
	],
	schema: {
		appName: 'ScrollShot for Mac',
		operatingSystem: 'macOS 12.3 or later (Apple Silicon & Intel)',
		priceCurrency: 'USD',
		featureList: [
			'Auto-stitched scrolling capture up to 30,000px',
			'19+ native annotation tools',
			'Beautify with gradients, padding, and shadows',
			'On-device Vision OCR and 30+ language translation',
			'Automatic PII and face redaction',
			'Native screen recording and timeline editing',
		],
	},
};

export function buildMacJsonLd(page: MacLandingData = enMacPage) {
	return [
		{
			'@context': 'https://schema.org',
			'@type': 'WebPage',
			name: page.meta.title,
			url: page.canonical,
			description: page.meta.description,
			inLanguage: page.lang,
		},
		{
			'@context': 'https://schema.org',
			'@type': 'SoftwareApplication',
			name: page.schema.appName,
			applicationCategory: 'UtilitiesApplication',
			operatingSystem: page.schema.operatingSystem,
			url: page.canonical,
			downloadUrl: page.downloadUrl,
			image: page.meta.image,
			description: page.meta.description,
			inLanguage: page.lang,
			offers: {
				'@type': 'Offer',
				price: '0',
				priceCurrency: page.schema.priceCurrency,
				availability: 'https://schema.org/InStock',
			},
			featureList: page.schema.featureList,
		},
		{
			'@context': 'https://schema.org',
			'@type': 'FAQPage',
			mainEntity: page.faqs.map(([question, answer]) => ({
				'@type': 'Question',
				name: question,
				acceptedAnswer: {
					'@type': 'Answer',
					text: answer,
				},
			})),
		},
	];
}

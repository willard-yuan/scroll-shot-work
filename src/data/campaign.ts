import { campaignLocale } from './appStore';
import { createHash } from 'node:crypto';

// Keep these identifiers stable, including when a post title or slug changes.
const articleIds: Record<string, string> = {
	'how-to-take-a-long-screenshot-on-iphone': 'iphone',
	'how-to-take-a-long-screenshot-on-iphone-duo': 'iphoneduo',
	'how-to-take-long-scrolling-screenshot-on-mac-2026': 'mac',
	'ios-stitching-engine-reverse-scroll': 'reverse',
	'ios-stitching-engine-v2': 'enginev2',
	'shortcuts-vs-scrollshot': 'shortcuts',
	'why-choose-scrollshot': 'why',
};

const shortId = (key: string) => createHash('sha256').update(key).digest('hex').slice(0, 12);

export function pageCampaign(path: string, lang: string, articleKey?: string) {
	const locale = lang.toLowerCase();
	const code = campaignLocale(locale);
	const route = path.replace(/\/+$/, '');
	const section = articleKey
		? 'blog_' + (articleIds[articleKey] ?? shortId(articleKey))
		: route.endsWith('/blog') ? 'blogindex'
		: route === '/stitch' ? 'stitch'
		: route === '/scrollshot-mac' || route.endsWith('/scrollshot-mac') ? 'mac'
		: !route || route === '/' + locale || route === '/' + code ? 'home'
		: 'page_' + shortId(route);
	return `web_${section}_${code}`;
}

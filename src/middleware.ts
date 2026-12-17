import { downloadUrl } from './data/appStore';
import { defineMiddleware } from 'astro:middleware';
import { parse, type DefaultTreeAdapterMap } from 'parse5';

// Handle both Astro components and Markdown links, without reserializing the page.
export const onRequest = defineMiddleware(async (_, next) => {
	const response = await next();
	if (!response.headers.get('content-type')?.includes('text/html')) return response;
	const html = await response.text();
	const edits: { start: number; end: number; href: string }[] = [];
	if (html.includes('apps.apple.com')) {
		const visit = (node: DefaultTreeAdapterMap['node'], campaign?: string) => {
			if ('tagName' in node && node.tagName === 'body') {
				campaign = node.attrs.find(attr => attr.name === 'data-campaign')?.value;
			}
			if (campaign && 'tagName' in node && node.tagName === 'a') {
				const href = node.attrs.find(attr => attr.name === 'href')?.value;
				const loc = node.sourceCodeLocation?.attrs?.href;
				if (loc && href?.startsWith('https://apps.apple.com/')) {
					const url = new URL(href);
					if (/\/id6760192003\/?$/.test(url.pathname)) {
						edits.push({ start: loc.startOffset, end: loc.endOffset, href: downloadUrl(campaign).replaceAll('&', '&amp;') });
					}
				}
			}
			if ('childNodes' in node) node.childNodes.forEach(child => visit(child, campaign));
		};
		visit(parse(html, { sourceCodeLocationInfo: true }));
	}
	let output = html;
	for (const { start, end, href } of edits.reverse()) {
		output = output.slice(0, start) + `href="${href}"` + output.slice(end);
	}
	const headers = new Headers(response.headers);
	headers.delete('content-length');
	return new Response(output, { status: response.status, statusText: response.statusText, headers });
});

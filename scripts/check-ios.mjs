import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Script } from 'node:vm';
import { parse } from 'parse5';

// Independent expectations prevent a shared configuration error passing both paths.
const regions = {
	en: 'us', zh: 'cn', 'zh-hant': 'tw', ja: 'jp', ko: 'kr', fr: 'fr', es: 'es',
	de: 'de', 'pt-br': 'br', it: 'it', vi: 'vn', nl: 'nl', ar: 'sa', pl: 'pl', th: 'th',
};
const localeCode = locale => ({ 'zh-hant': 'zht', 'pt-br': 'ptbr' })[locale] || locale;
function articleSection(slug) {
	if (slug.endsWith('on-mac')) return 'blog_mac';
	if (slug.endsWith('iphone-duo')) return 'blog_iphoneduo';
	if (slug.endsWith('iphone')) return 'blog_iphone';
	if (slug.endsWith('reverse-scroll')) return 'blog_reverse';
	if (slug.endsWith('engine-v2')) return 'blog_enginev2';
	if (slug.includes('shortcuts')) return 'blog_shortcuts';
	if (/^(why|warum|por-|perche|pourquoi|vi-sao|wae|wei-|naze)/.test(slug)) return 'blog_why';
	return 'blog_[a-z0-9]+';
}
const dir = process.argv[2] || 'dist';
const read = file => readFileSync(join(dir, file), 'utf8');
const redirect = read('go/ios/index.html');
const script = new Script(redirect.match(/<script>([\s\S]*?)<\/script>/)[1]);

// Exercise the generated redirect with no real navigation or analytics traffic.
async function scan(path, mode) {
	const link = new URL(redirect.match(/<a href="([^"]+)"/)[1]);
	const destinations = [];
	let analytics, timeout, event;
	script.runInNewContext({
		URLSearchParams,
		document: {
			querySelector: () => link, createElement: () => ({ dataset: {} }),
			head: { append: node => { analytics = node; } },
		},
		location: { search: new URL(path, 'https://scrollshot.work').search, replace: url => destinations.push(url) },
		window: { umami: { track: (name, data) => { event = [name, data.campaign]; } } },
		setTimeout: fn => { timeout = fn; }, clearTimeout: () => { timeout = undefined; },
	});
	if (mode === 'success') await analytics.onload();
	if (mode === 'blocked') analytics.onerror();
	timeout?.();
	assert.equal(destinations.length, 1, path);
	return { href: destinations[0], event };
}

const campaigns = new Set();
let count = 0;
for (const file of readdirSync(dir, { recursive: true })) {
	if (!file.endsWith('index.html') || file === 'go/ios/index.html') continue;
	const parts = file.split('/');
	const locale = Object.hasOwn(regions, parts[0]) ? parts.shift() : 'en';
	const code = localeCode(locale);
	const html = read(file);
	if (html.includes('<meta http-equiv="refresh"')) continue;
	const links = [];
	let body;
	function visit(node) {
		if (node.tagName === 'body' || node.tagName === 'a') {
			const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
			if (node.tagName === 'body') body = attrs;
			else if (attrs.href?.startsWith('https://apps.apple.com/') || 'data-download-ios' in attrs) links.push(attrs.href);
		}
		node.childNodes?.forEach(visit);
	}
	visit(parse(html));
	if (!links.length && !['index.html', 'blog', 'stitch'].includes(parts[0])) continue;
	assert(links.length && html.includes('id="ios-qr"'), file);
	const ct = body['data-campaign'];
	const section = parts.length === 1 ? 'home' : parts[0] === 'stitch' ? 'stitch'
		: parts[0] === 'scrollshot-mac' ? 'mac'
		: parts.length === 2 ? 'blogindex' : articleSection(parts[1]);
	assert.match(ct, new RegExp('^web_' + section + '_' + code + '$'), file);
	assert(!campaigns.has(ct), 'Duplicate campaign ' + ct);
	campaigns.add(ct);
	const path = body['data-ios-qr'];
	assert.equal(path, '/go/ios/?ct=' + ct, file);
	const result = await scan(path, 'success');
	assert.deepEqual(result.event, ['download_ios_qr_scan', ct], file);
	for (const href of links) {
		const url = new URL(href);
		assert.equal(url.origin, 'https://apps.apple.com', file);
		assert.match(url.pathname, new RegExp('^/' + regions[locale] + '/app/[^/]+/id6760192003$'), file);
		assert.deepEqual([...url.searchParams].sort(), [['ct', ct], ['mt', '8'], ['pt', '128617147']], file);
		assert.equal(result.href, href, file);
		count++;
	}
}
for (const locale of Object.keys(regions)) {
	const code = localeCode(locale);
	assert(campaigns.has('web_home_' + code), 'Missing homepage ' + locale);
}
for (const mode of ['blocked', 'timeout']) {
	const { href } = await scan('/go/ios/?ct=web_home_ja', mode);
	assert.match(href, /\/jp\/app\/.*ct=web_home_ja$/);
}
for (const ct of ['https://example.org', 'web_home_unknown', '']) {
	const { href, event } = await scan('/go/ios/?ct=' + ct);
	assert.equal(event, undefined);
	assert.match(href, /^https:\/\/apps\.apple\.com\/us\/app\/[^/]+\/id6760192003$/);
}
console.log('iOS verified:', Object.keys(regions).length, 'storefronts,', campaigns.size, 'campaigns,', count, 'links');

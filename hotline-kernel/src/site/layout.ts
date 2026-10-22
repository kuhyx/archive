import { siteUrl } from './base.js';
import { blocksToHtml, blocksToMarkdown, escapeHtml, escapeMd } from './blocks.js';
import { HOME, ROUTES, type Route, SITE_NAME, SITE_SUMMARY } from './routes.js';

/**
 * The one layout every page shares, the game page included: its head tags
 * (catalog, mirror, canonical, JSON-LD) and its body (navigation, content,
 * footer). Pages differ only by their row in the route table.
 */

const SOURCE_URL = 'https://github.com/kuhyx/hotline-kernel';

/**
 * Same palette as the game. On the game page the text sits below the mount
 * point: with JavaScript the game fills the window exactly as before; without
 * it the empty mount collapses and the page scrolls to the text.
 */
const SITE_CSS = [
  '#root:empty{display:none}',
  'body:has(#root:empty){overflow:auto}',
  'body{margin:0;background:#0a0612;color:#e8dff5}',
  '#site-info{max-width:72ch;margin:0 auto;padding:32px 20px 48px;font:16px/1.6 system-ui,sans-serif}',
  '#site-info a{color:#21e6c1}',
  '#site-info nav,#site-info footer{display:flex;gap:16px;flex-wrap:wrap;color:#8b7aa3}',
  '#site-info footer{margin-top:48px;border-top:1px solid #2b1b3d;padding-top:16px}',
  '#site-info table{border-collapse:collapse;width:100%}',
  '#site-info th,#site-info td{text-align:left;padding:4px 12px 4px 0;border-bottom:1px solid #2b1b3d}',
].join('\n');

const isListed = (route: Route): boolean => ROUTES.includes(route);

const ldScript = (data: Readonly<Record<string, unknown>>): string =>
  `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;

const gameLd = (base: string): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'VideoGame',
  '@id': `${base}#game`,
  name: SITE_NAME,
  description: SITE_SUMMARY,
  url: base,
  genre: ['First-person shooter', 'Action'],
  gamePlatform: 'Web browser',
  applicationCategory: 'Game',
  operatingSystem: 'Any',
  playMode: 'SinglePlayer',
  isAccessibleForFree: true,
  inLanguage: 'en',
  license: 'https://opensource.org/licenses/MIT',
  author: { '@type': 'Person', name: 'kuhy', url: 'https://github.com/kuhyx' },
  sameAs: SOURCE_URL,
});

const pageLd = (route: Route, base: string): Record<string, unknown> => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': siteUrl(base, route.slug),
  url: siteUrl(base, route.slug),
  name: route.title,
  description: route.description,
  inLanguage: 'en',
  isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: base },
  about: { '@id': `${base}#game` },
});

const indexTags = (route: Route, base: string): string[] => [
  `<link rel="canonical" href="${siteUrl(base, route.slug)}">`,
  `<link rel="alternate" type="text/markdown" href="${siteUrl(base, `${route.slug}index.md`)}">`,
  ldScript(route === HOME ? gameLd(base) : pageLd(route, base)),
];

/** Head tags for any page; the 404 page is kept out of indexes and mirrors. */
export const headTags = (route: Route, base: string): string => [
  `<meta name="description" content="${escapeHtml(route.description)}">`,
  `<link rel="ai-catalog" href="${siteUrl(base, '.well-known/ai-catalog.json')}" type="application/ai-catalog+json">`,
  ...isListed(route) ? indexTags(route, base) : ['<meta name="robots" content="noindex">'],
  `<style>${SITE_CSS}</style>`,
].join('\n');

const navLink = (route: Route, base: string, current: Route): string =>
  `<a href="${siteUrl(base, route.slug)}"${route === current ? ' aria-current="page"' : ''}>${escapeHtml(route.nav)}</a>`;

/** Navigation, the page's own content, and a footer with the discovery links. */
export const siteBody = (route: Route, base: string): string => [
  '<main id="site-info">',
  `<nav aria-label="Site">${ROUTES.map((r) => navLink(r, base, route)).join('\n')}</nav>`,
  `<h1>${escapeHtml(route.title)}</h1>`,
  `<p>${escapeHtml(route.description)}</p>`,
  blocksToHtml(route.blocks),
  `<footer><a href="${siteUrl(base, 'llms.txt')}">llms.txt</a>`,
  `<a href="${SOURCE_URL}">Source on GitHub</a><span>MIT licence</span></footer>`,
  '</main>',
].join('\n');

/** A complete static page. The game page is Vite's index.html instead. */
export const renderDocument = (route: Route, base: string): string => `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(route.title)} · ${SITE_NAME}</title>
${headTags(route, base)}
</head>
<body>
${siteBody(route, base)}
</body>
</html>
`;

/** The markdown mirror of a page: same title, description, blocks and links. */
export const toMirror = (route: Route, base: string): string => [
  `# ${escapeMd(route.title)}`,
  `> ${escapeMd(route.description)}`,
  blocksToMarkdown(route.blocks),
  '## Pages',
  ROUTES.map((r) => `- [${r.nav}](${siteUrl(base, r.slug)}): ${escapeMd(r.description)}`).join('\n'),
  '',
].join('\n\n');

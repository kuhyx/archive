import { siteUrl } from './base.js';
import { escapeHtml } from './blocks.js';
import { HOW_TO_PLAY } from './content/howToPlay.js';
import { ROUTES, type Route, SITE_NAME, SITE_SUMMARY } from './routes.js';

/**
 * The machine-facing files: robots.txt, sitemap.xml, llms.txt and the AI
 * Catalog. All of them list the route table against the one base url.
 */

/** Named so the intent is explicit: training crawlers are welcome too. */
const NAMED_AGENTS = ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended'];

const mirrorUrl = (base: string, route: Route): string => siteUrl(base, `${route.slug}index.md`);

export const robotsTxt = (base: string): string => [
  '# Every agent and crawler is welcome, training crawlers included.',
  'User-agent: *',
  'Allow: /',
  '',
  ...NAMED_AGENTS.map((a) => `User-agent: ${a}`),
  'Allow: /',
  '',
  `Sitemap: ${siteUrl(base, 'sitemap.xml')}`,
  '',
].join('\n');

export const sitemapXml = (base: string): string => [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...ROUTES.map((r) => `  <url><loc>${escapeHtml(siteUrl(base, r.slug))}</loc></url>`),
  '</urlset>',
  '',
].join('\n');

export const llmsTxt = (base: string): string => [
  `# ${SITE_NAME}`,
  `> ${SITE_SUMMARY}`,
  'The game runs in the browser and needs JavaScript. Every page below is plain HTML and has a markdown mirror.',
  '## Pages',
  ROUTES.map((r) => `- [${r.nav}](${siteUrl(base, r.slug)}): ${r.description}`).join('\n'),
  '## Markdown mirrors',
  ROUTES.map((r) => `- [${r.nav} (markdown)](${mirrorUrl(base, r)}): ${r.title} as markdown`).join('\n'),
  '',
].join('\n\n');

/** `urn:air:{publisher}:{namespace}:` with the host as publisher and the sub-path as namespace. */
const urnPrefix = (base: string): string => {
  const url = new URL(base);
  const namespace = url.pathname.split('/').filter(Boolean).join('.') || 'site';
  return `urn:air:${url.hostname}:${namespace}:`;
};

export const aiCatalog = (base: string): string => {
  const urn = urnPrefix(base);
  const entries = [
    { identifier: `${urn}llms`, displayName: 'llms.txt', type: 'text/plain', url: siteUrl(base, 'llms.txt') },
    { identifier: `${urn}sitemap`, displayName: 'Sitemap', type: 'application/xml', url: siteUrl(base, 'sitemap.xml') },
    ...ROUTES.map((r) => ({
      identifier: `${urn}page-${r.slug.replace(/\/$/u, '') || 'home'}`,
      displayName: `${r.title} (markdown)`,
      type: 'text/markdown',
      url: mirrorUrl(base, r),
    })),
  ];
  const doc = {
    specVersion: '1.0',
    host: { displayName: SITE_NAME, identifier: base, documentationUrl: siteUrl(base, HOW_TO_PLAY.slug) },
    entries,
  };
  return `${JSON.stringify(doc, null, 2)}\n`;
};

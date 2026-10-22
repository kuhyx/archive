import type { Plugin } from 'vite';
import { BASE_URL } from './base.js';
import { aiCatalog, llmsTxt, robotsTxt, sitemapXml } from './discovery.js';
import { headTags, renderDocument, siteBody, toMirror } from './layout.js';
import { HOME, NOT_FOUND, ROUTES } from './routes.js';

/**
 * Build-time glue: the game page keeps Vite's index.html and gains the shared
 * head tags plus no-JS text under its mount point; every other route, mirror
 * and discovery file is emitted into the bundle as a real file, because a
 * static host has no SPA fallback and a deep link that is not a file 404s.
 */

interface SiteFile {
  readonly fileName: string;
  readonly source: string;
}

const MOUNT = '<div id="root"></div>';

const insertAt = (html: string, marker: string, insert: string): string => {
  if (!html.includes(marker)) {
    throw new Error(`index.html lost its ${marker} marker`);
  }
  return html.replace(marker, insert);
};

export const injectHome = (html: string, base: string): string => insertAt(
  insertAt(html, '</head>', `${headTags(HOME, base)}\n</head>`),
  MOUNT,
  `${MOUNT}\n${siteBody(HOME, base)}`,
);

export const siteFiles = (base: string): readonly SiteFile[] => [
  { fileName: 'robots.txt', source: robotsTxt(base) },
  { fileName: 'sitemap.xml', source: sitemapXml(base) },
  { fileName: 'llms.txt', source: llmsTxt(base) },
  { fileName: '.well-known/ai-catalog.json', source: aiCatalog(base) },
  { fileName: '404.html', source: renderDocument(NOT_FOUND, base) },
  ...ROUTES.filter((r) => r !== HOME).map((r) => ({ fileName: `${r.slug}index.html`, source: renderDocument(r, base) })),
  ...ROUTES.map((r) => ({ fileName: `${r.slug}index.md`, source: toMirror(r, base) })),
];

interface Emitter {
  readonly emitFile: (file: { type: 'asset'; fileName: string; source: string }) => unknown;
}

export const agentReadyPlugin = (base: string = BASE_URL) => ({
  name: 'agent-ready-site',
  transformIndexHtml: (html: string): string => injectHome(html, base),
  generateBundle(this: Emitter): void {
    for (const file of siteFiles(base)) {
      this.emitFile({ type: 'asset', fileName: file.fileName, source: file.source });
    }
  },
}) satisfies Plugin;

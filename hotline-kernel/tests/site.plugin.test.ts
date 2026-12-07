import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { BASE_URL } from '../src/site/base.js';
import { agentReadyPlugin, injectHome, siteFiles } from '../src/site/plugin.js';
import { HOME, ROUTES } from '../src/site/routes.js';

const SUB = 'https://kuhyx.github.io/hotline-kernel/';
// Vitest runs from the repo root; happy-dom makes import.meta.url an http URL.
const SHELL = readFileSync('index.html', 'utf8');

const parse = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

describe('home page injection', () => {
  const html = injectHome(SHELL, SUB);
  const doc = parse(html);

  it('leaves the game mount and entry script exactly as they were', () => {
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('<script type="module" src="/src/main.tsx"></script>');
    expect(doc.title).toBe('Combat kernel');
  });

  it('fails the build loudly when the shell loses a marker it injects at', () => {
    expect(() => injectHome('<html><head></head><body></body></html>', SUB)).toThrow(/root/u);
    expect(() => injectHome('<div id="root"></div>', SUB)).toThrow(/head/u);
  });

  it('adds real text about the game after the mount point', () => {
    const info = doc.querySelector('#root + main#site-info');
    expect(info?.textContent.length).toBeGreaterThan(300);
    expect(info?.textContent).toContain(HOME.description);
  });

  it('links every content page and llms.txt with real hrefs', () => {
    const hrefs = [...doc.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const r of ROUTES) { expect(hrefs).toContain(`${SUB}${r.slug}`); }
    expect(hrefs).toContain(`${SUB}llms.txt`);
  });

  it('heads the page with catalog, mirror and VideoGame JSON-LD', () => {
    expect(doc.head.querySelector('link[rel="ai-catalog"]')?.getAttribute('href')).toBe(`${SUB}.well-known/ai-catalog.json`);
    expect(doc.head.querySelector('link[rel="alternate"][type="text/markdown"]')?.getAttribute('href')).toBe(`${SUB}index.md`);
    const ld = JSON.parse(doc.head.querySelector('script[type="application/ld+json"]')?.textContent ?? '{}') as Record<string, unknown>;
    expect(ld['@context']).toBe('https://schema.org');
    expect(ld['@type']).toBe('VideoGame');
    expect(ld['@id']).toBe(`${SUB}#game`);
    expect(ld['url']).toBe(SUB);
  });
});

describe('site files', () => {
  const files = siteFiles(SUB);
  const names = files.map((f) => f.fileName);

  it('emits every route as a real HTML file plus its markdown mirror', () => {
    for (const r of ROUTES) {
      expect(names).toContain(`${r.slug}index.md`);
      if (r !== HOME) { expect(names).toContain(`${r.slug}index.html`); }
    }
    // The game page is Vite's own index.html; emitting it here would clobber the bundle.
    expect(names).not.toContain('index.html');
  });

  it('emits the discovery files and the 404 page', () => {
    for (const n of ['robots.txt', 'sitemap.xml', 'llms.txt', '.well-known/ai-catalog.json', '404.html']) {
      expect(names).toContain(n);
    }
  });

  it('emits each file once, never empty', () => {
    expect(new Set(names).size).toBe(names.length);
    for (const f of files) { expect(f.source.length).toBeGreaterThan(50); }
  });
});

describe('vite plugin', () => {
  it('injects the home page and emits every site file into the bundle', () => {
    const plugin = agentReadyPlugin();
    expect(plugin.transformIndexHtml(SHELL)).toBe(injectHome(SHELL, BASE_URL));
    const emitFile = vi.fn();
    plugin.generateBundle.call({ emitFile });
    expect(emitFile).toHaveBeenCalledTimes(siteFiles(BASE_URL).length);
    expect(emitFile).toHaveBeenCalledWith({ type: 'asset', fileName: 'robots.txt', source: siteFiles(BASE_URL)[0]?.source });
  });
});

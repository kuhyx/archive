import { describe, expect, it } from 'vitest';
import { BASE_URL, siteUrl } from '../src/site/base.js';
import { aiCatalog, llmsTxt, robotsTxt, sitemapXml } from '../src/site/discovery.js';
import { ROUTES } from '../src/site/routes.js';

const SUB = 'https://kuhyx.github.io/hotline-kernel/';
const ROOT = 'https://example.org/';

const locs = (xml: string): string[] =>
  [...xml.matchAll(/<loc>(?<loc>[^<]+)<\/loc>/gu)].map((m) => m.groups?.['loc'] ?? '');

describe('base url', () => {
  it('defaults to the root of its own subdomain', () => {
    expect(BASE_URL).toBe('https://hotline-kernel.kuhy.duckdns.org/');
  });

  it('keeps the sub-path when resolving site urls', () => {
    expect(siteUrl(SUB, 'about/')).toBe(`${SUB}about/`);
    expect(siteUrl(SUB, '')).toBe(SUB);
    expect(siteUrl(ROOT, 'llms.txt')).toBe(`${ROOT}llms.txt`);
  });

  it('refuses a base without a trailing slash, which would drop the sub-path', () => {
    expect(() => siteUrl('https://kuhyx.github.io/hotline-kernel', 'about/')).toThrow(/trailing slash/u);
  });
});

describe('robots.txt', () => {
  const txt = robotsTxt(SUB);

  it('allows every agent, training crawlers included', () => {
    expect(txt).toMatch(/^User-agent: \*$/mu);
    for (const bot of ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended']) {
      expect(txt).toContain(`User-agent: ${bot}`);
    }
    expect(txt).toMatch(/^Allow: \/$/mu);
    expect(txt).not.toMatch(/Disallow/u);
  });

  it('points at the sitemap under the base url', () => {
    expect(txt).toMatch(new RegExp(`^Sitemap: ${SUB}sitemap\\.xml$`, 'mu'));
  });
});

describe('sitemap.xml', () => {
  it('lists every route as an absolute url under the sub-path', () => {
    expect(locs(sitemapXml(SUB))).toStrictEqual(ROUTES.map((r) => `${SUB}${r.slug}`));
  });

  it('follows the base when it is a bare origin', () => {
    expect(locs(sitemapXml(ROOT))).toStrictEqual(ROUTES.map((r) => `${ROOT}${r.slug}`));
  });

  it('is a urlset document', () => {
    expect(sitemapXml(SUB)).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org/u);
  });
});

describe('llms.txt', () => {
  const txt = llmsTxt(SUB);
  const lines = txt.split('\n');

  it('has the spec shape: H1, summary, H2 link lists', () => {
    expect(lines[0]).toMatch(/^# \S/u);
    expect(lines.slice(1, 4).some((l) => l.startsWith('> '))).toBe(true);
    expect(txt).toMatch(/^## Pages$/mu);
  });

  it('links every page and its markdown mirror with a note', () => {
    for (const r of ROUTES) {
      expect(txt).toContain(`](${SUB}${r.slug}): ${r.description}`);
      expect(txt).toContain(`](${SUB}${r.slug}index.md): `);
    }
  });
});

describe('ai-catalog.json', () => {
  const doc = JSON.parse(aiCatalog(SUB)) as {
    specVersion: string;
    host: { displayName: string; identifier: string };
    entries: { identifier: string; type: string; url: string }[];
  };

  it('is a valid AI Catalog with host info', () => {
    expect(doc.specVersion).toMatch(/^\d+\.\d+$/u);
    expect(doc.host.displayName).not.toBe('');
    expect(doc.host.identifier).toBe(SUB);
  });

  it('lists llms.txt, the sitemap and every markdown mirror', () => {
    const urls = doc.entries.map((e) => e.url);
    expect(urls).toContain(`${SUB}llms.txt`);
    expect(urls).toContain(`${SUB}sitemap.xml`);
    for (const r of ROUTES) { expect(urls).toContain(`${SUB}${r.slug}index.md`); }
  });

  it('gives every entry a unique urn identifier and a media type', () => {
    const ids = doc.entries.map((e) => e.identifier);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of doc.entries) {
      expect(e.identifier).toMatch(/^urn:air:kuhyx\.github\.io:hotline-kernel:/u);
      expect(e.type).toMatch(/^[a-z]+\/[a-z+.-]+$/u);
    }
  });

  it('names a namespace even when the base has no sub-path', () => {
    const root = JSON.parse(aiCatalog(ROOT)) as { entries: { identifier: string }[] };
    expect(root.entries[0]?.identifier).toMatch(/^urn:air:example\.org:site:/u);
  });
});

import { describe, expect, it } from 'vitest';
import { blocksToHtml, blocksToMarkdown } from '../src/site/blocks.js';
import { renderDocument, toMirror } from '../src/site/layout.js';
import { HOME, NOT_FOUND, ROUTES } from '../src/site/routes.js';

const SUB = 'https://kuhyx.github.io/hotline-kernel/';

const parse = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

const jsonLd = (doc: Document): Record<string, unknown>[] =>
  [...doc.querySelectorAll('script[type="application/ld+json"]')]
    .map((s) => JSON.parse(s.textContent) as Record<string, unknown>);

describe('content pages', () => {
  const pages = ROUTES.filter((r) => r !== HOME);

  it('has an about page and a how-to-play page besides the game', () => {
    expect(ROUTES[0]).toBe(HOME);
    expect(pages.map((r) => r.slug)).toStrictEqual(['how-to-play/', 'about/']);
  });

  it.each(pages)('$slug carries its content as plain HTML', (route) => {
    const doc = parse(renderDocument(route, SUB));
    expect(doc.title).toContain(route.title);
    expect(doc.querySelector('main')?.textContent.length).toBeGreaterThan(400);
    expect(doc.querySelectorAll('script:not([type="application/ld+json"])')).toHaveLength(0);
  });

  it.each(pages)('$slug links every other page with real hrefs', (route) => {
    const hrefs = [...parse(renderDocument(route, SUB)).querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const r of ROUTES) { expect(hrefs).toContain(`${SUB}${r.slug}`); }
    expect(hrefs).toContain(`${SUB}llms.txt`);
  });

  it.each(pages)('$slug advertises catalog, mirror and canonical in the head', (route) => {
    const { head } = parse(renderDocument(route, SUB));
    expect(head.querySelector('link[rel="ai-catalog"]')?.getAttribute('href')).toBe(`${SUB}.well-known/ai-catalog.json`);
    expect(head.querySelector('link[rel="alternate"][type="text/markdown"]')?.getAttribute('href')).toBe(`${SUB}${route.slug}index.md`);
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${SUB}${route.slug}`);
  });

  it.each(pages)('$slug carries a WebPage JSON-LD block that points at the game', (route) => {
    const [ld] = jsonLd(parse(renderDocument(route, SUB)));
    expect(ld?.['@context']).toBe('https://schema.org');
    expect(ld?.['@type']).toBe('WebPage');
    expect(ld?.['url']).toBe(`${SUB}${route.slug}`);
    expect(ld?.['about']).toStrictEqual({ '@id': `${SUB}#game` });
  });

  it('tells a reader how to play: controls and the tuning rig', () => {
    const text = parse(renderDocument(ROUTES[1]!, SUB)).body.textContent;
    for (const word of ['W A S D', 'Space', 'melee', 'rig', 'one hit']) { expect(text).toContain(word); }
  });
});

describe('404 page', () => {
  const doc = parse(renderDocument(NOT_FOUND, SUB));

  it('explains the miss in real text and links back to the game', () => {
    expect(doc.querySelector('main')?.textContent).toMatch(/not here/u);
    expect([...doc.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toContain(SUB);
  });

  it('is kept out of the index and has no canonical or mirror', () => {
    expect(doc.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
    expect(doc.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(doc.head.querySelector('link[type="text/markdown"]')).toBeNull();
  });
});

describe('markdown mirrors', () => {
  it.each(ROUTES)('$slug mirrors the page title, description and links', (route) => {
    const md = toMirror(route, SUB);
    expect(md.startsWith(`# ${route.title}\n\n> ${route.description}\n`)).toBe(true);
    expect(md).toContain(`- [${HOME.nav}](${SUB})`);
    expect(md).not.toMatch(/<[a-z]/u);
  });
});

describe('blocks', () => {
  const blocks = [
    { kind: 'h2', text: 'Keys & <tags>' },
    { kind: 'p', text: 'Use *this* [carefully] and `that`.' },
    { kind: 'ul', items: ['one', 'two'] },
    { kind: 'ol', items: ['first'] },
    { kind: 'table', head: ['Key', 'Action'], rows: [['a | b', 'c']] },
  ] as const;

  it('renders escaped HTML', () => {
    const html = blocksToHtml(blocks);
    expect(html).toContain('<h2>Keys &amp; &lt;tags&gt;</h2>');
    expect(html).toContain('<ul><li>one</li><li>two</li></ul>');
    expect(html).toContain('<ol><li>first</li></ol>');
    expect(html).toContain('<thead><tr><th>Key</th><th>Action</th></tr></thead>');
    expect(html).toContain('<td>a | b</td>');
  });

  it('renders escaped markdown', () => {
    const md = blocksToMarkdown(blocks);
    expect(md).toContain('## Keys & \\<tags\\>');
    expect(md).toContain('Use \\*this\\* \\[carefully\\] and \\`that\\`.');
    expect(md).toContain('- one\n- two');
    expect(md).toContain('1. first');
    expect(md).toContain('| Key | Action |\n| --- | --- |\n| a \\| b | c |');
  });
});

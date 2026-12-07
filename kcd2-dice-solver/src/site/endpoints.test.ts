/** The discovery endpoints: what a static host serves at each agent-facing URL. */

import type { APIContext } from "astro";
import { describe, expect, it } from "vitest";
import { GET as catalogGet } from "../pages/.well-known/ai-catalog.json.ts";
import { GET as llmsGet } from "../pages/llms.txt.ts";
import { GET as robotsGet } from "../pages/robots.txt.ts";
import { GET as sitemapGet } from "../pages/sitemap.xml.ts";
import { GET as mirrorGet, getStaticPaths } from "../pages/[...path].md.ts";
import { aiCatalog, llmsTxt, robotsTxt, sitemapXml } from "./discovery.ts";
import { PAGES, markdownPath } from "./pages.ts";
import { renderMarkdown } from "./renderMarkdown.ts";
import { CATALOG_TYPE, ORIGIN } from "./siteConfig.ts";

async function serve<P extends Record<string, unknown>>(
  get: (context: APIContext<P>) => Response | Promise<Response>,
  props: P = {} as P,
) {
  const response = await get({ props } as APIContext<P>);
  return { type: response.headers.get("Content-Type"), body: await response.text() };
}

describe("discovery endpoints", () => {
  it.each([
    ["robots.txt", robotsGet, robotsTxt(), "text/plain; charset=utf-8"],
    ["sitemap.xml", sitemapGet, sitemapXml(), "application/xml; charset=utf-8"],
    ["llms.txt", llmsGet, llmsTxt(), "text/plain; charset=utf-8"],
    ["ai-catalog.json", catalogGet, `${JSON.stringify(aiCatalog(), null, 2)}\n`, CATALOG_TYPE],
  ] as const)("%s serves the generated file with its content type", async (_name, get, body, type) => {
    expect(await serve(get)).toEqual({ type, body });
  });
});

describe("markdown mirrors", () => {
  const paths = getStaticPaths();

  it("emit one mirror per page at <path>index.md", () => {
    expect(paths.map(({ params }) => `/${params.path}.md`)).toEqual(PAGES.map(markdownPath));
  });

  it("serve the page as markdown", async () => {
    for (const { props } of paths) {
      expect(await serve(mirrorGet, props)).toEqual({ type: "text/markdown; charset=utf-8", body: renderMarkdown(props.page) });
    }
  });

  it("resolve every URL that llms.txt and the catalog advertise", () => {
    const served = new Set(["/", ...PAGES.map((page) => page.path), ...PAGES.map(markdownPath), "/llms.txt", "/sitemap.xml"]);
    const urls = [
      ...[...llmsTxt().matchAll(/\]\((https:[^)]+)\)/g)].map((match) => match[1]),
      ...aiCatalog().entries.map((entry) => entry.url),
    ];
    for (const url of urls) {
      expect(url.startsWith(ORIGIN), url).toBe(true);
      expect(served.has(url.slice(ORIGIN.length)), url).toBe(true);
    }
  });
});

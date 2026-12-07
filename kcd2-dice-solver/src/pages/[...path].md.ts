import type { APIRoute, GetStaticPaths } from "astro";
import { PAGES, markdownPath } from "../site/pages.ts";
import type { SitePage } from "../site/pageTypes.ts";
import { renderMarkdown } from "../site/renderMarkdown.ts";

/** `/index.md` for `/`, `/x/index.md` for `/x/`: the rest param is the path minus `.md`. */
export const getStaticPaths = (() =>
  PAGES.map((page) => ({
    params: { path: markdownPath(page).slice(1, -".md".length) },
    props: { page },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ page: SitePage }> = ({ props }) =>
  new Response(renderMarkdown(props.page), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });

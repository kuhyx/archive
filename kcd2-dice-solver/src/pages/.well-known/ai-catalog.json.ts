import type { APIRoute } from "astro";
import { aiCatalog } from "../../site/discovery.ts";
import { CATALOG_TYPE } from "../../site/siteConfig.ts";

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(aiCatalog(), null, 2)}\n`, { headers: { "Content-Type": CATALOG_TYPE } });

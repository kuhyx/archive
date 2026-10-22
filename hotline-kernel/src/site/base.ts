/**
 * The one place the site's public address lives. Every absolute URL in every
 * generated artifact (pages, sitemap, robots, llms.txt, catalog, JSON-LD) is
 * derived from it, so moving the site is a one-line edit.
 *
 * The site lives at the root of its own subdomain (same pattern as
 * dice.kuhy.duckdns.org): AgentReady expects robots.txt, llms.txt and
 * /.well-known/ at the origin root, which a sub-path host cannot provide.
 * Keep the trailing slash: `new URL('about/', base)` drops the last path
 * segment without it.
 */
export const BASE_URL = 'https://hotline-kernel.kuhy.duckdns.org/';

/** Absolute URL for a path relative to the site root, e.g. `about/`. */
export const siteUrl = (base: string, rel: string): string => {
  if (!base.endsWith('/')) {
    throw new Error(`base url needs a trailing slash: ${base}`);
  }
  return new URL(rel, base).href;
};

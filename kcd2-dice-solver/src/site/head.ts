/** Head tags and site navigation as data; the .astro layouts only lay them out. */

import type { SitePage } from "./pageTypes.ts";
import { PAGES, markdownPath } from "./pages.ts";
import { AUTHOR, LLMS_PATH, SITE_NAME, absoluteUrl } from "./siteConfig.ts";

export interface NavLink {
  readonly href: string;
  readonly label: string;
}

/** Sitemap pages are directory paths; they get a canonical URL and a mirror. */
export function isListed(page: SitePage): boolean {
  return page.path.endsWith("/");
}

export function navLinks(page: SitePage): readonly NavLink[] {
  return [
    ...PAGES.map((other) => ({ href: other.path, label: other.navLabel })),
    { href: LLMS_PATH, label: "llms.txt" },
    ...(isListed(page) ? [{ href: markdownPath(page), label: "This page as markdown" }] : []),
  ];
}

export function jsonLd(page: SitePage): Record<string, unknown> {
  const base = {
    "@context": "https://schema.org",
    "@type": page.schemaType,
    url: absoluteUrl(page.path),
    description: page.description,
    inLanguage: "en",
    author: { "@type": "Person", name: AUTHOR },
  };
  if (page.schemaType !== "WebApplication") {
    return { ...base, headline: page.heading, isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") } };
  }
  return {
    ...base,
    name: SITE_NAME,
    applicationCategory: "GameApplication",
    operatingSystem: "Any (runs in a web browser)",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    about: { "@type": "VideoGame", name: "Kingdom Come: Deliverance II" },
  };
}

/** Inserted raw, so `<` is escaped: no page text can close the script element. */
export function jsonLdScript(page: SitePage): string {
  return JSON.stringify(jsonLd(page)).replace(/</g, "\\u003c");
}

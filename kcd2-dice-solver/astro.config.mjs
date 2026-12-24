import { defineConfig } from "astro/config";
import { oneResponse } from "./scripts/one-response.ts";

// Static output only: the site is served as plain files from dist/ by the
// kcd2-dice Caddy container, so every page, mirror and discovery file must
// exist on disk. `site` is the one origin every absolute URL is built from
// (src/site/siteConfig.ts holds the same constant for the TS side).
export default defineConfig({
  site: "https://dice.kuhy.duckdns.org",
  output: "static",
  trailingSlash: "ignore",
  // Each page is one response under 14 KB, styles and script included. Only
  // the solver's worker is a file of its own: a worker has to be.
  build: { format: "directory", inlineStylesheets: "always" },
  vite: { build: { assetsInlineLimit: 100_000 } },
  integrations: [oneResponse()],
  devToolbar: { enabled: false },
  server: { port: 5174 },
});

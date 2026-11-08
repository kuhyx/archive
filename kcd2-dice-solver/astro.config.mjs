import { defineConfig } from "astro/config";

// Static output only: the site is served as plain files from dist/ by the
// kcd2-dice Caddy container, so every page, mirror and discovery file must
// exist on disk. `site` is the one origin every absolute URL is built from
// (src/site/siteConfig.ts holds the same constant for the TS side).
export default defineConfig({
  site: "https://dice.kuhy.duckdns.org",
  output: "static",
  trailingSlash: "ignore",
  build: { format: "directory" },
  devToolbar: { enabled: false },
  server: { port: 5174 },
});

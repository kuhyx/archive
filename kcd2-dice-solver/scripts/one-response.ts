/**
 * Every page fits in the first answer of the server.
 *
 * A server that knows nothing about a connection sends 10 packets, about
 * 14 KB, and then waits a full round trip for the browser. Astro puts each
 * page's styles and script in its HTML (astro.config.mjs); this step packs the
 * result for Caddy's `precompressed` and fails the build over the budget.
 */

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import type { AstroIntegration } from "astro";

/** Ten packets of 1,448 bytes, less the response headers, HTTP/2 frames and TLS records. */
const BUDGET = 14_000;
const TEXT = new Set([".css", ".html", ".js", ".json", ".md", ".svg", ".txt", ".xml"]);

/** Writes a `.br` and a `.gz` next to each text file; gives back each page's Brotli size. */
export function pack(dist: string): Map<string, number> {
  const pages = new Map<string, number>();
  const files = readdirSync(dist, { recursive: true, encoding: "utf8" });
  for (const file of files.filter((name) => TEXT.has(extname(name)))) {
    const raw = readFileSync(join(dist, file));
    const packed = brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } });
    writeFileSync(join(dist, `${file}.br`), packed);
    writeFileSync(join(dist, `${file}.gz`), gzipSync(raw, { level: 9 }));
    if (file.endsWith(".html")) pages.set(file, packed.length);
  }
  return pages;
}

export function oneResponse(): AstroIntegration {
  return {
    name: "one-response",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        for (const [page, bytes] of pack(fileURLToPath(dir))) {
          logger.info(`${page} ${String(bytes)} of ${String(BUDGET)} bytes`);
          if (bytes > BUDGET) throw new Error(`${page} is over the first-response budget`);
        }
      },
    },
  };
}

/**
 * jsdom, but modules are transformed for the server: only then can the Astro
 * Container API render `.astro` pages inside the same DOM tests that drive them.
 */

import type { Environment } from "vitest/runtime";
import { builtinEnvironments } from "vitest/runtime";

export default { ...builtinEnvironments.jsdom, name: "jsdom-ssr", viteEnvironment: "ssr" } satisfies Environment;

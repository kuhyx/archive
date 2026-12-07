/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";
import { cgroupMaxWorkers } from "./vitest.workers.mjs";

// One worker per CPU the cgroup may use (see vitest.workers.mjs); unset, and so
// vitest's default, when nothing caps the CPU.
const maxWorkers = cgroupMaxWorkers();

// Tests run under Astro's own Vite config so `.astro` imports resolve the way
// they do in the build (the element tests render the real pages through the
// Container API).
export default getViteConfig({
  test: {
    environment: "./src/test/jsdomSsr.ts",
    globals: true,
    include: ["src/**/*.test.ts"],
    setupFiles: ["./src/test/setup.ts"],
    ...(maxWorkers === undefined ? {} : { maxWorkers }),
    coverage: {
      provider: "v8",
      // vitest.workers.mjs sits at the root because this config imports it,
      // but it is real logic and is tested like the rest. `.astro` files are
      // markup; every script they carry is a one-line import of a .ts module.
      include: ["src/**/*.ts", "vitest.workers.mjs"],
      // solver.worker.ts is the worker entrypoint and client/main.ts the
      // element registration: pure wiring that cannot run under jsdom without
      // mocking away the thing under test. The built page exercises both.
      exclude: ["src/worker/solver.worker.ts", "src/client/main.ts", "src/test/**", "src/env.d.ts", "src/astro-modules.d.ts"],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});

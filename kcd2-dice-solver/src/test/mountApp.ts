/** Mount the real prerendered home page in jsdom, with every browser port stubbed. */

import { experimental_AstroContainer as AstroContainer } from "astro/container";
import Index from "../pages/index.astro";
import { configureDiceSolver } from "../client/diceSolver.ts";
import type { DiceSolverDeps } from "../client/diceSolver.ts";
import { defineElements } from "../client/elements.ts";
import { makeInlinePort } from "./fakePort.ts";
import { memoryStorage, stubUrl } from "./ports.ts";

const homeHtml = await (await AstroContainer.create()).renderToString(Index);

export function homeBody(): string {
  return new DOMParser().parseFromString(homeHtml, "text/html").body.innerHTML;
}

export function mountApp(deps: Partial<DiceSolverDeps> = {}): HTMLElement {
  configureDiceSolver({
    createPort: makeInlinePort,
    storage: memoryStorage(),
    urlHash: stubUrl(),
    clipboard: { writeText: () => Promise.resolve() },
    saveFile: () => undefined,
    schedule: (task) => {
      task();
    },
    ...deps,
  });
  defineElements();
  document.body.innerHTML = homeBody();
  const solver = document.querySelector<HTMLElement>("dice-solver");
  if (solver === null) {
    throw new Error("no <dice-solver> in the home page");
  }
  return solver;
}

export function unmountApp(): void {
  document.body.innerHTML = "";
  configureDiceSolver({});
}

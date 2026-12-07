/** The −/+ quantity control for one die, plus the wheel: up adds one, down removes one. */

import { h } from "./dom.ts";
import type { CountUpdater } from "./inventoryStore.ts";

export function clampCount(value: number, max: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(max, Math.max(0, Math.floor(value)));
}

/** Adjacent matched characters are grouped into runs, keeping unmatched text whole. */
export function highlightName(name: string, highlight: readonly number[]): Node[] {
  const marked = new Set(highlight);
  const runs: { text: string; hit: boolean }[] = [];
  for (let index = 0; index < name.length; index += 1) {
    const hit = marked.has(index);
    const last = runs.at(-1);
    if (last?.hit === hit) {
      last.text += name[index];
    } else {
      runs.push({ text: name[index], hit });
    }
  }
  return runs.map((run) => h(run.hit ? "mark" : "span", {}, run.text));
}

export interface Stepper {
  readonly element: HTMLElement;
  setValue: (value: number) => void;
}

export function createStepper(label: string, max: number, onChange: (update: CountUpdater) => void): Stepper {
  const step = (delta: number): void => {
    onChange((previous) => clampCount(previous + delta, max));
  };
  const remove = h("button", { type: "button", class: "stepper-button stepper-remove", "aria-label": `Remove one ${label}` }, "−");
  // <output> has an implicit status role, so its aria-label resolves for screen readers.
  const value = h("output", { class: "stepper-value", "aria-label": `How many ${label}` }, "0");
  const add = h("button", { type: "button", class: "stepper-button stepper-add", "aria-label": `Add one ${label}` }, "+");
  const element = h("div", { class: "stepper" }, remove, value, add);
  remove.addEventListener("click", () => {
    step(-1);
  });
  add.addEventListener("click", () => {
    step(1);
  });
  element.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      step(event.deltaY < 0 ? 1 : -1);
    },
    { passive: false },
  );
  return {
    element,
    setValue: (count) => {
      value.textContent = String(count);
      remove.disabled = count === 0;
      add.disabled = count >= max;
    },
  };
}

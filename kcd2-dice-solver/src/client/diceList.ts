/** `<dice-list>`: every die, fuzzy-filtered, with owned quantities. */

import { DICE, MAX_PER_DIE } from "../data/dice.ts";
import type { Die } from "../data/dice.ts";
import { fuzzyFilter } from "../lib/fuzzy.ts";
import { h } from "./dom.ts";
import type { CountUpdater } from "./inventoryStore.ts";
import { createStepper, highlightName } from "./quantityStepper.ts";
import type { Stepper } from "./quantityStepper.ts";

interface Row {
  readonly die: Die;
  readonly item: HTMLLIElement;
  readonly name: HTMLSpanElement;
  readonly stepper: Stepper;
}

/** x3: a uniform 1/6 face fills half the 11-14px strip; a third or more saturates. */
const BAR_SCALE = 300;

export class DiceList extends HTMLElement {
  onDieChange: (id: string, update: CountUpdater) => void = () => undefined;
  readonly #rows: Row[] = [];
  // `role="list"`: list-style:none makes Safari/VoiceOver drop list semantics.
  readonly #list = h("ul", { class: "die-list", role: "list" });
  readonly #empty = h("p", { class: "empty", hidden: "" });
  #query: string | null = null;

  update(query: string, counts: Readonly<Record<string, number>>): void {
    if (this.#rows.length === 0) {
      this.#rows.push(...DICE.map((die) => this.#buildRow(die)));
      this.replaceChildren(this.#list, this.#empty);
    }
    // Rows move only when the query changes, so focus survives count edits.
    if (query !== this.#query) {
      this.#query = query;
      this.#filter(query);
    }
    for (const row of this.#rows) {
      const count = counts[row.die.id] ?? 0;
      row.item.classList.toggle("owned", count > 0);
      row.stepper.setValue(count);
    }
  }

  #filter(query: string): void {
    const matches = fuzzyFilter(query, this.#rows, (row) => row.die.name);
    this.#empty.hidden = matches.length > 0;
    this.#list.hidden = matches.length === 0;
    this.#empty.textContent = matches.length > 0 ? "" : `No die matches “${query}”.`;
    this.#list.replaceChildren(
      ...matches.map(({ item: row, indices }) => {
        row.name.replaceChildren(...highlightName(row.die.name, indices));
        return row.item;
      }),
    );
  }

  #buildRow(die: Die): Row {
    const change = (update: CountUpdater): void => {
      this.onDieChange(die.id, update);
    };
    const name = h("span", { class: "die-name" }, die.name);
    const faces = h(
      "span",
      {
        class: "die-faces",
        title: die.weights.map((weight, face) => `${face + 1}: ${(weight * 100).toFixed(1)}%`).join("  "),
      },
      ...die.weights.map((weight) =>
        h("span", { class: "die-face" }, h("span", { class: "die-face-bar", style: `height: ${Math.min(100, weight * BAR_SCALE)}%` })),
      ),
    );
    // The name is ellipsised in narrow cells, so the tooltip carries it too.
    const main = h(
      "button",
      { type: "button", class: "die-main", title: `${die.name} — ${die.description}`, "aria-label": die.name },
      name,
      faces,
      die.wildcardFaces.length > 0 && h("span", { class: "die-tag" }, "wild"),
    );
    main.addEventListener("click", () => {
      change((previous) => Math.min(MAX_PER_DIE, previous + 1));
    });
    const stepper = createStepper(die.name, MAX_PER_DIE, change);
    return { die, item: h("li", { class: "die-row" }, main, stepper.element), name, stepper };
  }
}

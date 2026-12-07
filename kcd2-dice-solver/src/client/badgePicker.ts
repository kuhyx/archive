/** `<badge-picker>`: owned/not-owned toggles grouped by tier, the axis results are reported on. */

import { BADGES, TIERS } from "../data/badges.ts";
import { fuzzyFilter } from "../lib/fuzzy.ts";
import { h } from "./dom.ts";

interface Entry {
  readonly item: HTMLLIElement;
  readonly box: HTMLInputElement;
}

export class BadgePicker extends HTMLElement {
  onToggle: (id: string, owned: boolean) => void = () => undefined;
  readonly #entries = new Map<string, Entry>();
  readonly #sections: { readonly section: HTMLElement; readonly ids: readonly string[] }[] = [];

  update(query: string, owned: ReadonlySet<string>): void {
    if (this.#entries.size === 0) {
      this.#build();
    }
    const matched = new Set(fuzzyFilter(query, BADGES, (badge) => badge.name).map((match) => match.item.id));
    for (const [id, entry] of this.#entries) {
      entry.item.hidden = !matched.has(id);
      entry.box.checked = owned.has(id);
    }
    for (const { section, ids } of this.#sections) {
      section.hidden = !ids.some((id) => matched.has(id));
    }
  }

  #build(): void {
    const root = h("div", { class: "badge-picker" });
    for (const tier of TIERS) {
      const inTier = BADGES.filter((badge) => badge.tier === tier);
      const list = h("ul", { class: "badge-list" });
      for (const badge of inTier) {
        const box = h("input", { type: "checkbox" });
        box.addEventListener("change", () => {
          this.onToggle(badge.id, box.checked);
        });
        const item = h("li", {}, h("label", { title: badge.description }, box, h("span", {}, badge.name)));
        list.append(item);
        this.#entries.set(badge.id, { item, box });
      }
      const section = h("section", {}, h("h3", { class: `tier tier-${tier}` }, tier), list);
      this.#sections.push({ section, ids: inTier.map((badge) => badge.id) });
      root.append(section);
    }
    this.replaceChildren(root);
  }
}

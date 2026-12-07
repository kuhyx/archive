/**
 * `<dice-solver>`: swaps the prerendered intro for the app template and wires
 * the store, the solver worker and the widgets together.
 */

import { SET_SIZE } from "../core/searchGroups.ts";
import { browserClipboard, browserSaveFile, browserUrlHash, encodeInventoryHash, EMPTY } from "../lib/inventoryIo.ts";
import type { ClipboardPort, SavedInventory, SaveFilePort, UrlHashPort } from "../lib/inventoryIo.ts";
import { BadgePicker } from "./badgePicker.ts";
import { DiceList } from "./diceList.ts";
import { required } from "./dom.ts";
import { bindInventoryDialog } from "./inventoryDialog.ts";
import { InventoryStore } from "./inventoryStore.ts";
import type { Schedule } from "./inventoryStore.ts";
import { renderResult } from "./resultRenderer.ts";
import { SolverClient } from "./solverClient.ts";
import type { SolverPort } from "./solverClient.ts";

export interface DiceSolverDeps {
  readonly createPort: () => SolverPort;
  readonly storage: Pick<Storage, "getItem" | "setItem">;
  readonly urlHash: UrlHashPort;
  readonly clipboard: ClipboardPort;
  readonly saveFile: SaveFilePort;
  readonly schedule: Schedule;
}

// Module-level because the parser creates the element: there is no constructor to pass these to.
let overrides: Partial<DiceSolverDeps> = {};

export function configureDiceSolver(next: Partial<DiceSolverDeps>): void {
  overrides = next;
}

interface App {
  readonly store: InventoryStore;
  readonly solver: SolverClient;
  readonly render: () => void;
}

const ARRIVAL_LINK = "Loaded from a shared link — not saved on this device yet.";
const ARRIVAL_DAMAGED = "Some saved entries could not be read — not saved over yet.";

export class DiceSolver extends HTMLElement {
  #app: App | null = null;
  #disconnect = (): void => undefined;
  #query = "";
  #requested: SavedInventory | null = null;

  connectedCallback(): void {
    this.#app ??= this.#start();
    const { store, solver, render } = this.#app;
    const onPageHide = (): void => {
      store.flushHash();
    };
    const unsubscribe = store.subscribe(render);
    window.addEventListener("pagehide", onPageHide);
    this.#disconnect = () => {
      unsubscribe();
      solver.dispose();
      window.removeEventListener("pagehide", onPageHide);
    };
    this.#requested = null;
    render();
  }

  disconnectedCallback(): void {
    this.#disconnect();
  }

  #start(): App {
    const template = required(this, "template[data-app]", HTMLTemplateElement);
    this.replaceChildren(template.content.cloneNode(true));
    const find = (selector: string): HTMLElement => required(this, selector, HTMLElement);

    const urlHash = overrides.urlHash ?? browserUrlHash;
    const store = new InventoryStore(
      overrides.storage ?? window.localStorage,
      urlHash,
      ...(overrides.schedule === undefined ? [] : [overrides.schedule]),
    );
    const resultPanel = find("[data-result]");
    const solver = new SolverClient(
      (state) => {
        renderResult(resultPanel, state);
      },
      ...(overrides.createPort === undefined ? [] : [overrides.createPort]),
    );

    const list = required(this, "dice-list", DiceList);
    list.onDieChange = (id, update) => {
      store.setDieCount(id, update);
    };
    const picker = required(this, "badge-picker", BadgePicker);
    picker.onToggle = (id, owned) => {
      store.toggleBadge(id, owned);
    };
    const search = required(this, "[data-search]", HTMLInputElement);
    const clear = required(this, "[data-clear]", HTMLButtonElement);
    const count = find("[data-count]");
    const arrival = find("[data-arrival]");
    const arrivalText = find("[data-arrival-text]");
    const discard = find("[data-discard]");
    const droppedNotice = find("[data-dropped]");

    const render = (): void => {
      const { saved, dropped, linkApplied, persist, total } = store.state;
      count.textContent = `${total} ${total === 1 ? "die" : "dice"}`;
      clear.disabled = total === 0 && saved.badgeIds.length === 0;
      arrival.hidden = persist;
      arrivalText.textContent = persist ? "" : linkApplied ? ARRIVAL_LINK : ARRIVAL_DAMAGED;
      // Without Discard, turning a link down means Clear: emptiness written over unseen dice.
      discard.hidden = !linkApplied;
      droppedNotice.hidden = dropped.length === 0;
      droppedNotice.textContent = dropped.length === 0 ? "" : `Ignored: ${dropped.join(" ")}`;
      list.update(this.#query, saved.diceCounts);
      picker.update(this.#query, new Set(saved.badgeIds));
      if (saved !== this.#requested) {
        this.#requested = saved;
        solver.request(total < SET_SIZE ? null : { diceCounts: saved.diceCounts, badgeIds: saved.badgeIds });
      }
    };

    search.addEventListener("input", () => {
      this.#query = search.value;
      render();
    });
    clear.addEventListener("click", () => {
      store.replace(EMPTY);
    });
    find("[data-keep]").addEventListener("click", () => {
      store.keep();
    });
    discard.addEventListener("click", () => {
      store.discard();
    });
    bindInventoryDialog(this, {
      clipboard: overrides.clipboard ?? browserClipboard,
      saveFile: overrides.saveFile ?? browserSaveFile,
      inventory: () => store.state.saved,
      shareUrl: () => urlHash.base() + encodeInventoryHash(store.state.saved),
      onImport: (inventory) => {
        store.replace(inventory);
      },
    });
    return { store, solver, render };
  }
}

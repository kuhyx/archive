/** The inventory being edited: its source, when it is saved, and the URL fragment that mirrors it. */

import {
  STORAGE_KEY,
  decodeInventoryHash,
  encodeInventoryHash,
  isEmptyInventory,
  loadInventory,
  sameInventory,
} from "../lib/inventoryIo.ts";
import type { SavedInventory, UrlHashPort } from "../lib/inventoryIo.ts";

/** Applied to the latest count, so a burst of clicks or wheel ticks accumulates. */
export type CountUpdater = (previous: number) => number;

export interface InventoryState {
  readonly saved: SavedInventory;
  /** What this browser had before a link was applied, for Discard. */
  readonly stored: SavedInventory;
  readonly dropped: readonly string[];
  readonly linkApplied: boolean;
  /** False while changes are deliberately not written to storage. */
  readonly persist: boolean;
  readonly total: number;
}

export type Schedule = (task: () => void) => void;

const HASH_DELAY_MS = 200;

const defaultSchedule: Schedule = (task) => {
  setTimeout(task, HASH_DELAY_MS);
};

export class InventoryStore {
  readonly #storage: Pick<Storage, "getItem" | "setItem">;
  readonly #urlHash: UrlHashPort;
  readonly #schedule: Schedule;
  readonly #listeners = new Set<() => void>();
  readonly #stored: SavedInventory;
  readonly #dropped: readonly string[];
  readonly #linkApplied: boolean;
  #saved: SavedInventory;
  #persist: boolean;
  #hashPending = false;

  constructor(storage: Pick<Storage, "getItem" | "setItem">, urlHash: UrlHashPort, schedule: Schedule = defaultSchedule) {
    this.#storage = storage;
    this.#urlHash = urlHash;
    this.#schedule = schedule;
    const stored = loadInventory(storage);
    const fromLink = decodeInventoryHash(urlHash.read());
    this.#stored = stored.inventory;
    // An empty link would let Keep write emptiness over saved dice; our own
    // synced fragment on reload is no link either.
    this.#linkApplied =
      fromLink !== null &&
      !isEmptyInventory(fromLink.inventory) &&
      !sameInventory(fromLink.inventory, stored.inventory);
    this.#saved = this.#linkApplied && fromLink !== null ? fromLink.inventory : stored.inventory;
    this.#dropped = this.#linkApplied && fromLink !== null ? fromLink.dropped : stored.dropped;
    // Unsaved until consent (Keep or any edit): overwriting a loadout is unrecoverable.
    this.#persist = !this.#linkApplied && this.#dropped.length === 0;
    this.flushHash();
  }

  get state(): InventoryState {
    return {
      saved: this.#saved,
      stored: this.#stored,
      dropped: this.#dropped,
      linkApplied: this.#linkApplied,
      persist: this.#persist,
      total: Object.values(this.#saved.diceCounts).reduce((sum, count) => sum + count, 0),
    };
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  setDieCount(id: string, update: CountUpdater): void {
    const previous = this.#saved;
    const count = update(previous.diceCounts[id] ?? 0);
    const diceCounts = Object.fromEntries(Object.entries(previous.diceCounts).filter(([key]) => key !== id));
    if (count > 0) {
      diceCounts[id] = count;
    }
    this.#commit({ ...previous, diceCounts });
  }

  toggleBadge(id: string, owned: boolean): void {
    const { badgeIds } = this.#saved;
    this.#commit({
      ...this.#saved,
      badgeIds: owned ? [...badgeIds, id] : badgeIds.filter((existing) => existing !== id),
    });
  }

  replace(inventory: SavedInventory): void {
    this.#commit(inventory);
  }

  discard(): void {
    this.#commit(this.#stored);
  }

  keep(): void {
    this.#commit(this.#saved);
  }

  /** Also called on pagehide, so a fast reload never sees a stale fragment. */
  flushHash(): void {
    this.#hashPending = false;
    const want = isEmptyInventory(this.#saved) ? "" : encodeInventoryHash(this.#saved);
    if (this.#urlHash.read() === want) {
      return;
    }
    if (want === "") {
      this.#urlHash.clear();
    } else {
      this.#urlHash.write(want);
    }
  }

  #commit(next: SavedInventory): void {
    this.#persist = true;
    this.#saved = next;
    this.#storage.setItem(STORAGE_KEY, JSON.stringify(next));
    if (!this.#hashPending) {
      this.#hashPending = true;
      this.#schedule(() => {
        if (this.#hashPending) {
          this.flushHash();
        }
      });
    }
    for (const listener of this.#listeners) {
      listener();
    }
  }
}

/** In-memory stand-ins for storage and the URL. */

import { STORAGE_KEY } from "../lib/inventoryIo.ts";
import type { SavedInventory, UrlHashPort } from "../lib/inventoryIo.ts";

export type MemoryStorage = Pick<Storage, "getItem" | "setItem"> & { readonly writes: () => number };

export function memoryStorage(initial?: string): MemoryStorage {
  const store = new Map<string, string>();
  let writes = 0;
  if (initial !== undefined) {
    store.set(STORAGE_KEY, initial);
  }
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      writes += 1;
      store.set(key, value);
    },
    writes: () => writes,
  };
}

export function readSaved(storage: Pick<Storage, "getItem">): SavedInventory {
  return JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}") as SavedInventory;
}

export type StubUrl = UrlHashPort & { readonly current: () => string; readonly writes: () => number };

export function stubUrl(initial = ""): StubUrl {
  let hash = initial;
  let writes = 0;
  return {
    read: () => hash,
    write: (next) => {
      writes += 1;
      hash = next;
    },
    clear: () => {
      writes += 1;
      hash = "";
    },
    base: () => "https://dice.example/",
    current: () => hash,
    writes: () => writes,
  };
}

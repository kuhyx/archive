import { describe, expect, it } from "vitest";
import { BADGES } from "../data/badges.ts";
import { EMPTY, decodeInventoryHash, encodeInventoryHash } from "../lib/inventoryIo.ts";
import type { SavedInventory } from "../lib/inventoryIo.ts";
import { memoryStorage, readSaved, stubUrl } from "../test/ports.ts";
import { InventoryStore } from "./inventoryStore.ts";

const mine: SavedInventory = { diceCounts: { ordinary: 6 }, badgeIds: [] };
const theirs: SavedInventory = { diceCounts: { weighted: 6 }, badgeIds: [] };
const now = (fn: () => void): void => {
  fn();
};

function open(stored?: SavedInventory | string, hash = "") {
  const storage = memoryStorage(typeof stored === "string" || stored === undefined ? stored : JSON.stringify(stored));
  const url = stubUrl(hash);
  const store = new InventoryStore(storage, url, now);
  return { storage, url, store };
}

describe("InventoryStore sources", () => {
  it("restores what this browser saved", () => {
    const { store } = open(mine);
    expect(store.state.saved).toEqual(mine);
    expect(store.state.total).toBe(6);
    expect(store.state.persist).toBe(true);
  });

  it("prefers a link over whatever this browser had saved, without writing it", () => {
    const { store, storage } = open(mine, encodeInventoryHash(theirs));
    expect(store.state.saved).toEqual(theirs);
    expect(store.state.linkApplied).toBe(true);
    expect(store.state.persist).toBe(false);
    expect(readSaved(storage)).toEqual(mine);
    expect(storage.writes()).toBe(0);
  });

  it("treats its own hash on reload as the saved inventory, not a link", () => {
    const reordered = { diceCounts: { weighted: 2, ordinary: 4 }, badgeIds: [BADGES[1].id, BADGES[0].id] };
    const { store } = open(reordered, encodeInventoryHash({ diceCounts: { ordinary: 4, weighted: 2 }, badgeIds: [BADGES[0].id, BADGES[1].id] }));
    expect(store.state.linkApplied).toBe(false);
    expect(store.state.persist).toBe(true);
  });

  it("ignores a link that carries no dice or badges", () => {
    const { store } = open(mine, encodeInventoryHash(EMPTY));
    expect(store.state.saved).toEqual(mine);
    expect(store.state.linkApplied).toBe(false);
  });

  it("keeps the saved inventory when the link is damaged", () => {
    const { store } = open(mine, "#i=%%%");
    expect(store.state.saved).toEqual(mine);
    expect(store.state.dropped).toEqual([]);
  });

  it("reports what a shared link had to drop", () => {
    const { store } = open(undefined, encodeInventoryHash({ diceCounts: { ordinary: 6, nope: 1 }, badgeIds: [] }));
    expect(store.state.dropped.join(" ")).toMatch(/nope/);
  });

  it("does not silently truncate a saved entry it cannot read", () => {
    const { store, storage } = open(JSON.stringify({ diceCounts: { ordinary: 6, gone: 2 }, badgeIds: [] }));
    expect(store.state.dropped.join(" ")).toMatch(/gone/);
    expect(store.state.persist).toBe(false);
    expect(storage.writes()).toBe(0);
    store.keep();
    expect(readSaved(storage)).toEqual(mine);
  });
});

describe("InventoryStore URL hash", () => {
  it("leaves the URL alone on an empty visit", () => {
    const { url } = open();
    expect(url.writes()).toBe(0);
  });

  it("replaces a fragment that decoded to nothing", () => {
    const { url } = open(mine, "#junk");
    expect(decodeInventoryHash(url.current())?.inventory).toEqual(mine);
  });

  it("clears a fragment that decoded to nothing when there is nothing to share", () => {
    const { url } = open(undefined, "#i=");
    expect(url.current()).toBe("");
  });

  it("follows every change, so a reload restores exactly what is on screen", () => {
    const { store, url } = open(mine);
    store.setDieCount("weighted", () => 2);
    expect(decodeInventoryHash(url.current())?.inventory).toEqual({
      diceCounts: { ordinary: 6, weighted: 2 },
      badgeIds: [],
    });
    store.replace(EMPTY);
    expect(url.current()).toBe("");
  });

  it("coalesces a burst of edits into one URL write", () => {
    const pending: (() => void)[] = [];
    const url = stubUrl();
    const store = new InventoryStore(memoryStorage(), url, (fn) => pending.push(fn));
    for (let i = 0; i < 5; i += 1) {
      store.setDieCount("ordinary", (n) => n + 1);
    }
    expect(pending).toHaveLength(1);
    store.flushHash();
    expect(url.writes()).toBe(1);
    pending[0]();
    expect(url.writes()).toBe(1);
  });

  it("schedules with a timer by default", async () => {
    const url = stubUrl();
    const store = new InventoryStore(memoryStorage(), url);
    store.setDieCount("ordinary", () => 1);
    expect(url.writes()).toBe(0);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(url.writes()).toBe(1);
  });
});

describe("InventoryStore edits", () => {
  it("persists as soon as the visitor edits anything", () => {
    const { store, storage } = open(mine, encodeInventoryHash(theirs));
    store.setDieCount("ordinary", (n) => n + 1);
    expect(store.state.persist).toBe(true);
    expect(readSaved(storage).diceCounts).toEqual({ weighted: 6, ordinary: 1 });
  });

  it("drops a die when its count reaches zero", () => {
    const { store } = open(mine);
    store.setDieCount("ordinary", () => 0);
    expect(store.state.saved.diceCounts).toEqual({});
  });

  it("accumulates updates against the latest count", () => {
    const { store } = open();
    store.setDieCount("ordinary", (n) => n + 1);
    store.setDieCount("ordinary", (n) => n + 1);
    expect(store.state.saved.diceCounts.ordinary).toBe(2);
  });

  it("toggles a badge on and off", () => {
    const { store, storage } = open();
    store.toggleBadge("x", true);
    expect(readSaved(storage).badgeIds).toEqual(["x"]);
    store.toggleBadge("x", false);
    expect(store.state.saved.badgeIds).toEqual([]);
  });

  it("restores the visitor's own inventory when a link is discarded", () => {
    const { store, storage, url } = open(mine, encodeInventoryHash(theirs));
    store.discard();
    expect(store.state.saved).toEqual(mine);
    expect(store.state.persist).toBe(true);
    expect(readSaved(storage)).toEqual(mine);
    expect(decodeInventoryHash(url.current())?.inventory).toEqual(mine);
  });

  it("notifies subscribers until they unsubscribe", () => {
    const { store } = open();
    let calls = 0;
    const off = store.subscribe(() => {
      calls += 1;
    });
    store.keep();
    off();
    store.keep();
    expect(calls).toBe(1);
  });
});

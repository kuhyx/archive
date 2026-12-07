/** Shared links, damaged saves, and import/export through the dialog. */

import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY, EXPORT_FILENAME, decodeInventoryHash, encodeInventoryHash } from "../lib/inventoryIo.ts";
import type { SavedInventory } from "../lib/inventoryIo.ts";
import { mountApp, unmountApp } from "../test/mountApp.ts";
import { memoryStorage, readSaved, stubUrl } from "../test/ports.ts";

const mine: SavedInventory = { diceCounts: { ordinary: 6 }, badgeIds: [] };
const theirs: SavedInventory = { diceCounts: { weighted: 6 }, badgeIds: ["tin_might"] };
const ARRIVAL = /Loaded from a shared link/;

function withLink(link: SavedInventory | string, stored: SavedInventory = mine) {
  const storage = memoryStorage(JSON.stringify(stored));
  const url = stubUrl(typeof link === "string" ? link : encodeInventoryHash(link));
  mountApp({ storage, urlHash: url });
  return { storage, url };
}

afterEach(() => {
  unmountApp();
});

describe("shared links", () => {
  it("prefers a link over whatever this browser had saved, without saving it", () => {
    const { storage } = withLink(theirs);
    expect(screen.getByText("6 dice")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Tin Might badge" })).toBeChecked();
    expect(screen.getByText(ARRIVAL)).toBeInTheDocument();
    expect(readSaved(storage)).toEqual(mine);
  });

  it("persists once Keep is pressed, and the banner goes", async () => {
    const { storage } = withLink(theirs);
    await userEvent.click(screen.getByRole("button", { name: "Keep" }));
    expect(readSaved(storage)).toEqual(theirs);
    expect(screen.queryByText(ARRIVAL)).not.toBeInTheDocument();
  });

  it("persists as soon as the visitor edits anything", async () => {
    const { storage } = withLink(theirs);
    await userEvent.click(screen.getByRole("checkbox", { name: "Tin Might badge" }));
    expect(readSaved(storage)).toEqual({ ...theirs, badgeIds: [] });
    expect(screen.queryByText(ARRIVAL)).not.toBeInTheDocument();
  });

  it("restores the visitor's own inventory when a link is discarded", async () => {
    const { storage, url } = withLink(theirs);
    await userEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(readSaved(storage)).toEqual(mine);
    expect(decodeInventoryHash(url.current())?.inventory).toEqual(mine);
  });

  it("shows no banner on an ordinary visit or on reloading its own hash", () => {
    withLink(mine);
    expect(screen.queryByText(ARRIVAL)).not.toBeInTheDocument();
  });

  it("ignores a link that carries no dice or badges", () => {
    withLink(EMPTY);
    expect(screen.getByText("6 dice")).toBeInTheDocument();
    expect(screen.queryByText(ARRIVAL)).not.toBeInTheDocument();
  });

  it("keeps the saved inventory when the link is damaged, and replaces the fragment", () => {
    const { url } = withLink("#i=%%%");
    expect(screen.getByText("6 dice")).toBeInTheDocument();
    expect(decodeInventoryHash(url.current())?.inventory).toEqual(mine);
  });

  it("reports what a shared link had to drop", () => {
    withLink(encodeInventoryHash({ diceCounts: { weighted: 6, nope: 1 }, badgeIds: [] }));
    expect(screen.getByText(/^Ignored:.*nope/)).toBeInTheDocument();
  });

  it("keeps the URL hash in step with every edit", async () => {
    const storage = memoryStorage();
    const url = stubUrl();
    mountApp({ storage, urlHash: url });
    await userEvent.type(screen.getByLabelText("Search dice and badges"), "wei");
    await userEvent.click(screen.getByLabelText("Add one Weighted die"));
    expect(decodeInventoryHash(url.current())?.inventory).toEqual({ diceCounts: { weighted: 1 }, badgeIds: [] });
  });
});

describe("a saved inventory that no longer parses cleanly", () => {
  const damaged = JSON.stringify({ diceCounts: { ordinary: 6, gone: 2 }, badgeIds: [] });

  it("says what it could not read, and only commits once accepted", async () => {
    const storage = memoryStorage(damaged);
    mountApp({ storage });
    expect(screen.getByText(/could not be read/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Discard" })).toBeNull();
    expect(storage.getItem("kcd2-dice-solver.inventory")).toBe(damaged);
    await userEvent.click(screen.getByRole("button", { name: "Keep" }));
    expect(readSaved(storage)).toEqual(mine);
  });
});

describe("import / export dialog", () => {
  function openDialog(deps: Parameters<typeof mountApp>[0] = {}) {
    const storage = memoryStorage(JSON.stringify(theirs));
    const saveFile = vi.fn();
    const clipboard = { writeText: vi.fn<(text: string) => Promise<void>>().mockResolvedValue() };
    mountApp({ storage, saveFile, clipboard, ...deps });
    return { storage, saveFile, clipboard, open: () => userEvent.click(screen.getByRole("button", { name: "Import / export" })) };
  }

  it("opens and closes", async () => {
    const { open } = openDialog();
    const dialog = screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
    expect(dialog.open).toBe(false);
    await open();
    expect(dialog.open).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(dialog.open).toBe(false);
  });

  it("downloads the inventory as parseable JSON", async () => {
    const { open, saveFile } = openDialog();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Download .json" }));
    expect(saveFile).toHaveBeenCalledWith(EXPORT_FILENAME, expect.any(String));
    expect(JSON.parse(saveFile.mock.calls[0][1] as string)).toEqual(theirs);
    expect(screen.getByText(`Saved ${EXPORT_FILENAME}.`)).toBeInTheDocument();
  });

  it("copies the JSON and the share link", async () => {
    const { open, clipboard } = openDialog();
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Copy JSON" }));
    expect(await screen.findByText("JSON copied.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByText("Link copied.")).toBeInTheDocument();
    expect(clipboard.writeText).toHaveBeenLastCalledWith(`https://dice.example/${encodeInventoryHash(theirs)}`);
  });

  it("falls back to the textarea when the clipboard refuses", async () => {
    const { open } = openDialog({ clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Copy JSON" }));
    expect(await screen.findByText(/Copy failed/)).toHaveClass("bad");
    expect(JSON.parse(screen.getByLabelText<HTMLTextAreaElement>("Inventory JSON").value)).toEqual(theirs);
    expect(screen.getByRole("button", { name: "Import pasted" })).toBeEnabled();
  });

  it("imports a pasted inventory, replacing the whole thing", async () => {
    const { open, storage } = openDialog();
    await open();
    expect(screen.getByRole("button", { name: "Import pasted" })).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Inventory JSON"), JSON.stringify(mine).replace(/[{[]/g, "$&$&"));
    await userEvent.click(screen.getByRole("button", { name: "Import pasted" }));
    expect(readSaved(storage)).toEqual(mine);
    expect(screen.getByText("Imported.")).toBeInTheDocument();
  });

  it("refuses an unusable payload and changes nothing", async () => {
    const { open, storage } = openDialog();
    await open();
    await userEvent.type(screen.getByLabelText("Inventory JSON"), "nonsense");
    await userEvent.click(screen.getByRole("button", { name: "Import pasted" }));
    expect(screen.getByText(/^Nothing imported/)).toHaveClass("bad");
    expect(readSaved(storage)).toEqual(theirs);
  });

  it("imports what it can and says what it ignored", async () => {
    const { open } = openDialog();
    await open();
    const payload = JSON.stringify({ diceCounts: { ordinary: 6, nope: 1 }, badgeIds: [] });
    await userEvent.type(screen.getByLabelText("Inventory JSON"), payload.replace(/[{[]/g, "$&$&"));
    await userEvent.click(screen.getByRole("button", { name: "Import pasted" }));
    expect(screen.getByText(/^Imported\. Ignored:.*nope/)).toBeInTheDocument();
  });

  it("imports an uploaded file, ignores a dismissed picker, and reports an unreadable file", async () => {
    const { open, storage } = openDialog();
    await open();
    const input = screen.getByLabelText<HTMLInputElement>("Load a .json file");
    await userEvent.upload(input, new File([JSON.stringify(mine)], "x.json", { type: "application/json" }));
    expect(await screen.findByText("Imported.")).toBeInTheDocument();
    expect(readSaved(storage)).toEqual(mine);

    Object.defineProperty(input, "files", { value: [], configurable: true });
    input.dispatchEvent(new Event("change"));
    Object.defineProperty(input, "files", { value: null, configurable: true });
    input.dispatchEvent(new Event("change"));

    const broken = new File(["x"], "x.json");
    broken.text = () => Promise.reject(new Error("io"));
    Object.defineProperty(input, "files", { value: [broken], configurable: true });
    input.dispatchEvent(new Event("change"));
    expect(await screen.findByText("Could not read that file.")).toBeInTheDocument();
  });
});

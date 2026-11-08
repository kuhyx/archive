/** The import/export `<dialog>`: a file, the clipboard, or a share link. */

import { EXPORT_FILENAME, isUsable, parseInventoryJson, serialiseInventory } from "../lib/inventoryIo.ts";
import type { ClipboardPort, SavedInventory, SaveFilePort } from "../lib/inventoryIo.ts";
import { required } from "./dom.ts";

export interface InventoryDialogDeps {
  readonly clipboard: ClipboardPort;
  readonly saveFile: SaveFilePort;
  readonly inventory: () => SavedInventory;
  readonly shareUrl: () => string;
  readonly onImport: (inventory: SavedInventory) => void;
}

export function bindInventoryDialog(root: ParentNode, deps: InventoryDialogDeps): void {
  const dialog = required(root, "[data-io]", HTMLDialogElement);
  const text = required(dialog, "[data-io-text]", HTMLTextAreaElement);
  const importButton = required(dialog, "[data-io-import]", HTMLButtonElement);
  const status = required(dialog, "[data-io-status]", HTMLElement);
  const on = (selector: string, type: string, handler: () => void): void => {
    required(root, selector, HTMLElement).addEventListener(type, handler);
  };

  const report = (ok: boolean, message: string): void => {
    status.hidden = false;
    status.textContent = message;
    status.classList.toggle("bad", !ok);
  };
  const setText = (value: string): void => {
    text.value = value;
    importButton.disabled = value.trim() === "";
  };
  const apply = (raw: string): void => {
    const result = parseInventoryJson(raw);
    const { inventory, dropped } = result;
    if (!isUsable(result)) {
      report(false, `Nothing imported. ${dropped.join(" ")}`);
      return;
    }
    deps.onImport(inventory);
    report(true, dropped.length === 0 ? "Imported." : `Imported. Ignored: ${dropped.join(" ")}`);
  };
  const copy = (value: string, what: string): void => {
    deps.clipboard.writeText(value).then(
      () => {
        report(true, `${what} copied.`);
      },
      () => {
        // Insecure origin or no user gesture: leave the payload to copy by hand.
        setText(value);
        report(false, "Copy failed — select the text below and copy it.");
      },
    );
  };

  on("[data-io-open]", "click", () => {
    dialog.showModal();
  });
  on("[data-io-close]", "click", () => {
    dialog.close();
  });
  on("[data-io-download]", "click", () => {
    deps.saveFile(EXPORT_FILENAME, serialiseInventory(deps.inventory()));
    report(true, `Saved ${EXPORT_FILENAME}.`);
  });
  on("[data-io-copy-json]", "click", () => {
    copy(serialiseInventory(deps.inventory()), "JSON");
  });
  on("[data-io-copy-link]", "click", () => {
    copy(deps.shareUrl(), "Link");
  });
  on("[data-io-import]", "click", () => {
    apply(text.value);
  });
  text.addEventListener("input", () => {
    setText(text.value);
  });
  const file = required(dialog, "[data-io-file]", HTMLInputElement);
  file.addEventListener("change", () => {
    const { files } = file;
    if (files === null || files.length === 0) {
      return;
    }
    files[0].text().then(apply, () => {
      report(false, "Could not read that file.");
    });
  });
}

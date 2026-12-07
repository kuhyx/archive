/** The whole app, driven through the real page: the solver itself runs in-process. */

import { fireEvent, screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HOME_PAGE } from "../site/pages.ts";
import { homeBody, mountApp, unmountApp } from "../test/mountApp.ts";
import { makePort } from "../test/fakePort.ts";
import { memoryStorage, readSaved } from "../test/ports.ts";
import { configureDiceSolver } from "./diceSolver.ts";
import { defineElements } from "./elements.ts";
import { CRASHED } from "./solverClient.ts";

afterEach(() => {
  unmountApp();
  vi.unstubAllGlobals();
});

const saved = (diceCounts: Record<string, number>, badgeIds: string[] = []) =>
  memoryStorage(JSON.stringify({ diceCounts, badgeIds }));

async function searchWeighted(): Promise<void> {
  await userEvent.type(screen.getByLabelText("Search dice and badges"), "wei");
}

describe("prerendered page", () => {
  it("serves the intro without JavaScript and swaps it for the app on upgrade", () => {
    document.body.innerHTML = homeBody();
    expect(document.querySelector(".prose h1")?.textContent).toBe(HOME_PAGE.heading);
    expect(document.querySelector("a[href='/how-it-works/']")).not.toBeNull();
    configureDiceSolver({ createPort: () => makePort(), storage: memoryStorage() });
    defineElements();
    defineElements();
    expect(document.querySelector(".prose")).toBeNull();
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "How it works" })).toHaveAttribute("href", "/how-it-works/");
  });

  it("refuses a page whose app template went missing", () => {
    defineElements();
    expect(() => {
      const element = document.createElement("dice-solver");
      (element as unknown as { connectedCallback: () => void }).connectedCallback();
    }).toThrow(/template/);
    expect(() => {
      (document.createElement("dice-solver") as unknown as { disconnectedCallback: () => void }).disconnectedCallback();
    }).not.toThrow();
  });
});

describe("app", () => {
  it("asks for dice before anything is entered", () => {
    mountApp();
    expect(screen.getByText(/Add at least six dice/)).toBeInTheDocument();
    expect(screen.getByText("0 dice")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear" })).toBeDisabled();
  });

  it("finds a die by fuzzy search, adds six by clicking, and solves", async () => {
    mountApp();
    await searchWeighted();
    const add = within(screen.getAllByRole("listitem")[0]).getByRole("button", { name: "Weighted die" });
    for (let i = 0; i < 6; i += 1) {
      await userEvent.click(add);
    }
    expect(screen.getByText("6 dice")).toBeInTheDocument();
    expect(screen.getByText("Best loadout")).toBeInTheDocument();
    expect(screen.getByText("6×")).toBeInTheDocument();
    expect(screen.getByText(/Provably optimal/)).toBeInTheDocument();
  });

  it("narrows both dice and badges with the search box, and restores them", async () => {
    mountApp();
    const all = document.querySelectorAll(".die-row").length;
    await userEvent.type(screen.getByLabelText("Search dice and badges"), "emperor");
    expect(document.querySelectorAll(".die-row").length).toBeLessThan(all);
    expect(screen.getAllByRole("checkbox").filter((box) => box.closest("li")?.hidden !== true).length).toBeGreaterThan(0);
    await userEvent.clear(screen.getByLabelText("Search dice and badges"));
    expect(document.querySelectorAll(".die-row")).toHaveLength(all);
  });

  it("accumulates a rapid burst of clicks and wheel ticks", async () => {
    mountApp();
    await searchWeighted();
    const add = within(screen.getAllByRole("listitem")[0]).getByRole("button", { name: "Weighted die" });
    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(add);
    }
    const counter = screen.getByLabelText("How many Weighted die");
    const stepper = counter.closest(".stepper");
    if (stepper === null) {
      throw new Error("no stepper");
    }
    for (let i = 0; i < 2; i += 1) {
      fireEvent.wheel(stepper, { deltaY: -120 });
    }
    expect(counter).toHaveTextContent("6");
    fireEvent.wheel(stepper, { deltaY: 120 });
    expect(screen.getByText("5 dice")).toBeInTheDocument();
  });

  it("ranks the badges you own alongside the dice", () => {
    mountApp({ storage: saved({ weighted: 6 }, ["gold_emperors", "gold_defence"]) });
    const results = within(screen.getByText("Best loadout").closest<HTMLElement>(".result") ?? document.body);
    expect(results.getByText("Gold Emperor's badge")).toBeInTheDocument();
    expect(results.getByText(/situational/)).toBeInTheDocument();
  });

  it("toggles a badge from the picker and persists it", async () => {
    const storage = memoryStorage();
    mountApp({ storage });
    const box = screen.getByRole("checkbox", { name: "Gold Emperor's badge" });
    await userEvent.click(box);
    expect(readSaved(storage).badgeIds).toEqual(["gold_emperors"]);
    expect(box).toBeChecked();
    expect(screen.getByRole("button", { name: "Clear" })).toBeEnabled();
    await userEvent.click(box);
    expect(readSaved(storage).badgeIds).toEqual([]);
  });

  it("restores a saved inventory and uses the singular for one die", () => {
    mountApp({ storage: saved({ weighted: 1 }) });
    expect(screen.getByText("1 die")).toBeInTheDocument();
  });

  it("persists changes for next time", async () => {
    const storage = memoryStorage();
    mountApp({ storage });
    await searchWeighted();
    await userEvent.click(screen.getByLabelText("Add one Weighted die"));
    expect(readSaved(storage)).toEqual({ diceCounts: { weighted: 1 }, badgeIds: [] });
  });

  it("clears everything on request", async () => {
    mountApp({ storage: saved({ weighted: 6 }, ["tin_might"]) });
    expect(screen.getByText("Best loadout")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByText("0 dice")).toBeInTheDocument();
    expect(screen.getByText(/Add at least six dice/)).toBeInTheDocument();
  });

  it("surfaces a solver error rather than showing nothing", () => {
    const port = makePort();
    mountApp({ createPort: () => port, storage: saved({ weighted: 6 }) });
    expect(screen.getByText("Solving…")).toBeInTheDocument();
    port.reply({ id: port.sent[0].id, ok: false, error: "Something broke" });
    expect(screen.getByText("Something broke")).toBeInTheDocument();
  });

  it("recovers from a worker crash: an error, then a fresh solve on the next edit", async () => {
    const ports: ReturnType<typeof makePort>[] = [];
    mountApp({
      createPort: () => {
        const port = makePort();
        ports.push(port);
        return port;
      },
      storage: saved({ weighted: 6 }),
    });
    ports[0].crash();
    expect(screen.getByText(CRASHED)).toBeInTheDocument();
    await searchWeighted();
    await userEvent.click(screen.getByLabelText("Remove one Weighted die"));
    await userEvent.click(screen.getByLabelText("Add one Weighted die"));
    expect(ports).toHaveLength(2);
    expect(screen.getByText("Solving…")).toBeInTheDocument();
  });

  it("terminates the worker when the app leaves the page", () => {
    const port = makePort();
    mountApp({ createPort: () => port, storage: saved({ weighted: 6 }) });
    unmountApp();
    expect(port.terminations()).toBe(1);
  });

  it("keeps working after being moved in the page", async () => {
    const ports: ReturnType<typeof makePort>[] = [];
    const solver = mountApp({
      createPort: () => {
        const port = makePort();
        ports.push(port);
        return port;
      },
      storage: saved({ weighted: 6 }),
    });
    document.body.append(document.createElement("main"));
    document.querySelector("main")?.append(solver);
    expect(ports[0].terminations()).toBe(1);
    expect(ports).toHaveLength(2);
    await searchWeighted();
    await userEvent.click(screen.getByLabelText("Remove one Weighted die"));
    expect(screen.getByText("5 dice")).toBeInTheDocument();
  });

  it("does not re-solve when only the search changes", async () => {
    const port = makePort();
    mountApp({ createPort: () => port, storage: saved({ weighted: 6 }) });
    await searchWeighted();
    expect(port.sent).toHaveLength(1);
  });

  it("falls back to the browser's own ports when none are injected", () => {
    vi.stubGlobal(
      "Worker",
      class {
        addEventListener = vi.fn();
        removeEventListener = vi.fn();
        postMessage = vi.fn();
      },
    );
    window.localStorage.setItem("kcd2-dice-solver.inventory", JSON.stringify({ diceCounts: { weighted: 2 }, badgeIds: [] }));
    configureDiceSolver({});
    defineElements();
    document.body.innerHTML = homeBody();
    expect(screen.getByText("2 dice")).toBeInTheDocument();
    window.dispatchEvent(new Event("pagehide"));
    expect(window.location.hash).toMatch(/^#i=/);
    window.localStorage.clear();
    window.history.replaceState(null, "", window.location.pathname);
  });
});

describe("layout", () => {
  it("gives the left column to the dice and nothing else", () => {
    mountApp();
    const inventory = document.querySelector("section.inventory");
    expect(inventory?.querySelector(".die-list")).not.toBeNull();
    expect(inventory?.querySelector(".toolbar")).toBeNull();
    expect(inventory?.querySelector("h1")).toBeNull();
    expect(inventory?.querySelector(".badges")).toBeNull();
  });

  it("keeps the badges collapsed until asked for", () => {
    mountApp();
    expect(document.querySelector("details.badges")).not.toHaveAttribute("open");
  });
});

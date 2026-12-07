import { screen } from "@testing-library/dom";
import { afterEach, describe, expect, it } from "vitest";
import type { SolveResponse } from "../core/solve.ts";
import type { Die } from "../data/dice.ts";
import { ordinary, response } from "../test/fixtures.ts";
import { renderResult, summariseDice } from "./resultRenderer.ts";
import type { SolverState } from "./solverClient.ts";

function show(state: Partial<SolverState>): HTMLElement {
  const panel = document.createElement("div");
  panel.className = "result";
  document.body.append(panel);
  renderResult(panel, { result: null, error: null, solving: false, ...state });
  return panel;
}

afterEach(() => {
  document.body.innerHTML = "";
});

const badge = (id: string, name: string, effect: object) => ({
  id,
  name,
  description: "",
  tier: "gold" as const,
  effect,
});

describe("renderResult", () => {
  it("prompts for dice, says it is working, or shows an error", () => {
    const panel = show({});
    expect(screen.getByText(/Add at least six dice/)).toBeInTheDocument();
    renderResult(panel, { result: null, error: null, solving: true });
    expect(screen.getByText("Solving…")).toBeInTheDocument();
    renderResult(panel, { result: response, error: "Need at least 6 dice", solving: false });
    expect(screen.getByText("Need at least 6 dice")).toBeInTheDocument();
    expect(screen.queryByText("Best loadout")).not.toBeInTheDocument();
  });

  it("shows the loadout and its numbers, and whether it is proven", () => {
    show({ result: response });
    expect(screen.getByText("6×")).toBeInTheDocument();
    expect(screen.getByText("Ordinary die")).toBeInTheDocument();
    expect(screen.getByText("399")).toBeInTheDocument();
    expect(screen.getByText("3.09%")).toBeInTheDocument();
    expect(screen.getByText("900")).toBeInTheDocument();
    expect(screen.getByText(/Provably optimal/)).toBeInTheDocument();
    expect(screen.getByText(/Tick the badges you own/)).toBeInTheDocument();
  });

  it("admits a local search result and lists runners-up", () => {
    show({
      result: {
        ...response,
        optimal: false,
        alternatives: [{ dice: new Array<Die>(6).fill(ordinary), evaluation: response.evaluation }],
      },
    });
    expect(screen.getByText(/not proven/)).toBeInTheDocument();
    expect(screen.getByText("Runners-up")).toBeInTheDocument();
  });

  it("shows the pick, its value and its reasoning for each tier", () => {
    const withBadges: SolveResponse = {
      ...response,
      badges: [
        {
          tier: "gold",
          ranked: [
            {
              badge: badge("gold_emperors", "Gold Emperor's badge", { kind: "scoring", rules: { emperorTriple: true } }),
              pointsPerGame: 1234,
              reason: "Changes the scoring table.",
              dice: new Array<Die>(6).fill(ordinary),
            },
            {
              badge: badge("gold_warlord", "Gold Warlord badge", { kind: "multiplier", factor: 2, uses: 1 }),
              pointsPerGame: 567,
              reason: "Doubles a good turn.",
              dice: null,
            },
            {
              badge: badge("gold_defence", "Gold Defence badge", { kind: "defence" }),
              pointsPerGame: null,
              reason: "Situational.",
              dice: null,
            },
          ],
        },
        {
          tier: "tin",
          ranked: [
            {
              badge: { ...badge("tin_x", "Tin X", { kind: "defence" }), tier: "tin" },
              pointsPerGame: null,
              reason: "Alone.",
              dice: null,
            },
          ],
        },
      ],
    } as SolveResponse;
    show({ result: withBadges });
    expect(screen.getByText("Gold Emperor's badge")).toBeInTheDocument();
    expect(screen.getByText(/~1,234 pts\/game/)).toBeInTheDocument();
    expect(screen.getByText("Changes the scoring table.")).toBeInTheDocument();
    expect(screen.getByText(/With this badge, bring: 6× Ordinary die/)).toBeInTheDocument();
    expect(screen.getByText("Gold Warlord badge — ~567 pts/game")).toBeInTheDocument();
    expect(screen.getByText("Gold Defence badge — situational")).toBeInTheDocument();
    expect(screen.getByText("Tin X")).toBeInTheDocument();
  });

  it("dims the panel while a fresh solve is running", () => {
    expect(show({ result: response, solving: true })).toHaveClass("result", "stale");
  });
});

describe("summariseDice", () => {
  it("collapses duplicates and orders by count", () => {
    const other = { ...ordinary, id: "other" };
    expect(summariseDice([other, ordinary, ordinary]).map(({ die, count }) => [die.id, count])).toEqual([
      ["ordinary", 2],
      ["other", 1],
    ]);
  });
});

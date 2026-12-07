/** Fills ResultPanel.astro from a solver state: six dice, their numbers, a badge per tier. */

import type { BadgeRecommendation } from "../core/badgeBaseline.ts";
import type { SolveResponse } from "../core/solve.ts";
import type { Die } from "../data/dice.ts";
import { h } from "./dom.ts";
import type { SolverState } from "./solverClient.ts";

export function summariseDice(dice: readonly Die[]): { die: Die; count: number }[] {
  const byId = new Map<string, { die: Die; count: number }>();
  for (const die of dice) {
    const existing = byId.get(die.id);
    if (existing) {
      existing.count += 1;
    } else {
      byId.set(die.id, { die, count: 1 });
    }
  }
  return [...byId.values()].sort((a, b) => b.count - a.count);
}

const points = (value: number): string => Math.round(value).toLocaleString("en-GB");

const diceText = (dice: readonly Die[]): string =>
  summariseDice(dice)
    .map(({ die, count }) => `${count}× ${die.name}`)
    .join(", ");

const stat = (term: string, ...value: (Node | string)[]): HTMLElement => h("div", {}, h("dt", {}, term), h("dd", {}, ...value));

function badgeSection({ tier, ranked }: BadgeRecommendation): HTMLElement {
  const [best, ...rest] = ranked;
  return h(
    "section",
    { class: "badge-result" },
    h("h3", { class: `tier tier-${tier}` }, tier),
    h(
      "p",
      { class: "badge-pick" },
      h("strong", {}, best.badge.name),
      best.pointsPerGame !== null && h("span", { class: "badge-value" }, ` ~${points(best.pointsPerGame)} pts/game`),
    ),
    h("p", { class: "badge-reason" }, best.reason),
    best.dice !== null && h("p", { class: "badge-reason" }, `With this badge, bring: ${diceText(best.dice)}`),
    rest.length > 0 &&
      h(
        "details",
        {},
        h("summary", {}, `Other ${tier} badges`),
        h(
          "ul",
          {},
          ...rest.map((valuation) =>
            h(
              "li",
              {},
              valuation.badge.name +
                (valuation.pointsPerGame === null ? " — situational" : ` — ~${points(valuation.pointsPerGame)} pts/game`),
            ),
          ),
        ),
      ),
  );
}

function answer(result: SolveResponse): Node[] {
  return [
    h("h2", {}, "Best loadout"),
    h(
      "ul",
      { class: "loadout" },
      ...summariseDice(result.dice).map(({ die, count }) =>
        h("li", {}, h("span", { class: "loadout-count" }, `${count}×`), h("span", { class: "loadout-name" }, die.name)),
      ),
    ),
    h(
      "dl",
      { class: "stats" },
      stat("Expected score per throw", points(result.evaluation.ev)),
      stat("Bust chance", `${(result.evaluation.bustProbability * 100).toFixed(2)}%`),
      stat("Good throw (90th pct)", points(result.evaluation.p90)),
      stat(
        "Simulated points per turn",
        points(result.simulation.meanPerTurn),
        h("small", {}, ` ± ${result.simulation.standardError.toFixed(1)}`),
      ),
    ),
    h(
      "p",
      { class: "provenance" },
      `${result.optimal ? "Provably optimal: every possible loadout was evaluated." : "Best found by local search — near-optimal, not proven."} Chosen from ${result.inventorySize} dice.`,
    ),
    ...(result.alternatives.length > 0
      ? [
          h(
            "details",
            { class: "alternatives" },
            h("summary", {}, "Runners-up"),
            h(
              "ul",
              {},
              ...result.alternatives.map((alternative) =>
                h("li", {}, h("span", { class: "alt-ev" }, points(alternative.evaluation.ev)), diceText(alternative.dice)),
              ),
            ),
          ),
        ]
      : []),
    h("h2", {}, "Best badge per tier"),
    ...(result.badges.length === 0
      ? [h("p", { class: "empty" }, "Tick the badges you own to have them ranked.")]
      : result.badges.map(badgeSection)),
  ];
}

export function renderResult(panel: HTMLElement, { result, error, solving }: SolverState): void {
  panel.classList.toggle("stale", error === null && result !== null && solving);
  if (error !== null) {
    panel.replaceChildren(h("p", { class: "empty" }, error));
  } else if (result === null) {
    panel.replaceChildren(h("p", { class: "empty" }, solving ? "Solving…" : "Add at least six dice to get a recommendation."));
  } else {
    panel.replaceChildren(...answer(result));
  }
}

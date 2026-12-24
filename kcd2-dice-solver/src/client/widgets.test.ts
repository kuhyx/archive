/** The dice list, steppers and badge picker, driven as plain elements. */

import { fireEvent, screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BADGES, TIERS } from "../data/badges.ts";
import { DICE, MAX_PER_DIE } from "../data/dice.ts";
import type { BadgePicker } from "./badgePicker.ts";
import type { DiceList } from "./diceList.ts";
import { defineElements } from "./elements.ts";
import { clampCount, createStepper, highlightName } from "./quantityStepper.ts";
import type { CountUpdater } from "./inventoryStore.ts";

defineElements();

afterEach(() => {
  document.body.innerHTML = "";
});

function diceList(query: string, counts: Record<string, number> = {}) {
  const onDieChange = vi.fn<(id: string, update: CountUpdater) => void>();
  const list = document.createElement("dice-list") as DiceList;
  list.onDieChange = onDieChange;
  document.body.append(list);
  list.update(query, counts);
  return { list, onDieChange };
}

const total = (calls: [CountUpdater][], from = 0): number => calls.reduce((n, [update]) => update(n), from);

describe("clampCount", () => {
  it("keeps a value inside the range, floors fractions and rejects nonsense", () => {
    expect(clampCount(3, 6)).toBe(3);
    expect(clampCount(-1, 6)).toBe(0);
    expect(clampCount(9, 6)).toBe(6);
    expect(clampCount(2.7, 6)).toBe(2);
    expect(clampCount(Number.NaN, 6)).toBe(0);
  });
});

describe("stepper", () => {
  function stepper(value: number) {
    const onChange = vi.fn<(update: CountUpdater) => void>();
    const control = createStepper("Ordinary die", 6, onChange);
    document.body.append(control.element);
    control.setValue(value);
    return { control, onChange };
  }

  it("adds and removes one with the buttons", async () => {
    const { onChange } = stepper(2);
    await userEvent.click(screen.getByLabelText("Add one Ordinary die"));
    await userEvent.click(screen.getByLabelText("Remove one Ordinary die"));
    expect(onChange.mock.calls.map(([update]) => update(2))).toEqual([3, 1]);
  });

  it("disables the buttons at the ends of the range", () => {
    const { control } = stepper(0);
    expect(screen.getByLabelText("Remove one Ordinary die")).toBeDisabled();
    control.setValue(6);
    expect(screen.getByLabelText("Add one Ordinary die")).toBeDisabled();
  });

  it("accumulates a burst of wheel ticks, up and down", () => {
    const { control, onChange } = stepper(0);
    for (let i = 0; i < 6; i += 1) {
      fireEvent.wheel(control.element, { deltaY: -120 });
    }
    expect(total(onChange.mock.calls)).toBe(6);
    fireEvent.wheel(control.element, { deltaY: 120 });
    expect(total(onChange.mock.calls)).toBe(5);
  });

  it("shows the count as a readout inside the stepper", () => {
    stepper(3);
    const readout = screen.getByLabelText("How many Ordinary die");
    expect(readout).toHaveTextContent("3");
    expect(readout.parentElement).toHaveClass("stepper");
  });
});

describe("highlightName", () => {
  it("marks the matched characters in runs and leaves the rest alone", () => {
    const p = document.createElement("p");
    p.append(...highlightName("Die", [0, 2]));
    expect(p.querySelectorAll("mark")).toHaveLength(2);
    expect(p.textContent).toBe("Die");
  });
});

describe("<dice-list>", () => {
  it("shows every die when the query is empty", () => {
    diceList("");
    expect(screen.getAllByRole("listitem")).toHaveLength(DICE.length);
  });

  it("narrows to the Weighted die on a three-letter query, highlighted", () => {
    diceList("wei");
    const row = screen.getAllByRole("listitem")[0];
    expect(within(row).getByRole("button", { name: "Weighted die" })).toBeInTheDocument();
    expect(within(row).getByText("Wei").tagName).toBe("MARK");
  });

  it("finds a die by a fragment from the middle of its name", () => {
    diceList("grozav");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("keeps the closest die when nothing matches, and recovers", () => {
    const { list } = diceList("qqqqq");
    const kept = screen.getAllByRole("listitem").length;
    expect(kept).toBeGreaterThan(0);
    expect(kept).toBeLessThan(DICE.length);
    list.update("", {});
    expect(screen.getAllByRole("listitem")).toHaveLength(DICE.length);
  });

  it("marks owned rows, tags wildcard dice, and shows the count", () => {
    const { list } = diceList("", { weighted: 4 });
    expect(screen.getByLabelText("How many Weighted die")).toHaveTextContent("4");
    expect(screen.getByRole("button", { name: "Weighted die" }).closest("li")).toHaveClass("owned");
    expect(document.querySelectorAll(".die-tag").length).toBe(DICE.filter((d) => d.wildcardFaces.length > 0).length);
    list.update("", {});
    expect(screen.getByRole("button", { name: "Weighted die" }).closest("li")).not.toHaveClass("owned");
  });

  it("adds one per row click, stopping at the maximum, and says which die", async () => {
    const { onDieChange } = diceList("wei");
    await userEvent.click(screen.getByRole("button", { name: "Weighted die" }));
    expect(onDieChange.mock.calls[0][0]).toBe("weighted");
    expect(onDieChange.mock.calls[0][1](MAX_PER_DIE)).toBe(MAX_PER_DIE);
    await userEvent.click(screen.getByLabelText("Add one Weighted die"));
    expect(onDieChange.mock.calls[1][1](0)).toBe(1);
  });

  it("keeps rows (and focus) in place when only counts change", () => {
    const { list } = diceList("");
    const row = screen.getAllByRole("listitem")[3];
    list.update("", { [DICE[3].id]: 1 });
    expect(screen.getAllByRole("listitem")[3]).toBe(row);
  });

  it("does nothing until it is given a handler", async () => {
    const list = document.createElement("dice-list") as DiceList;
    document.body.append(list);
    list.update("wei", {});
    await userEvent.click(screen.getByRole("button", { name: "Weighted die" }));
    expect(screen.getByLabelText("How many Weighted die")).toHaveTextContent("0");
  });
});

describe("<badge-picker>", () => {
  function picker(query: string, owned: string[] = []) {
    const onToggle = vi.fn<(id: string, owned: boolean) => void>();
    const element = document.createElement("badge-picker") as BadgePicker;
    element.onToggle = onToggle;
    document.body.append(element);
    element.update(query, new Set(owned));
    return { element, onToggle };
  }

  it("groups badges under their tier", () => {
    picker("");
    expect(document.querySelectorAll("badge-picker h3")).toHaveLength(TIERS.length);
    expect(screen.getAllByRole("checkbox")).toHaveLength(BADGES.length);
  });

  it("hides a tier with no matching badge, and restores it", () => {
    const { element } = picker("emperor");
    const visible = [...document.querySelectorAll<HTMLElement>("badge-picker section")].filter((s) => !s.hidden);
    expect(visible.length).toBeLessThan(TIERS.length);
    element.update("", new Set());
    expect([...document.querySelectorAll<HTMLElement>("badge-picker section")].every((s) => !s.hidden)).toBe(true);
  });

  it("reflects which badges are owned and reports a toggle both ways", async () => {
    const { onToggle } = picker("", [BADGES[0].id]);
    const box = screen.getByRole("checkbox", { name: BADGES[0].name });
    expect(box).toBeChecked();
    await userEvent.click(box);
    expect(onToggle).toHaveBeenLastCalledWith(BADGES[0].id, false);
    await userEvent.click(screen.getByRole("checkbox", { name: BADGES[1].name }));
    expect(onToggle).toHaveBeenLastCalledWith(BADGES[1].id, true);
  });

  it("does nothing until it is given a handler", async () => {
    const element = document.createElement("badge-picker") as BadgePicker;
    document.body.append(element);
    element.update("", new Set());
    await userEvent.click(screen.getByRole("checkbox", { name: BADGES[0].name }));
    expect(screen.getByRole("checkbox", { name: BADGES[0].name })).toBeChecked();
  });
});

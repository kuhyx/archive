import { BadgePicker } from "./badgePicker.ts";
import { DiceList } from "./diceList.ts";
import { DiceSolver } from "./diceSolver.ts";

const ELEMENTS: readonly (readonly [string, CustomElementConstructor])[] = [
  // Children first: <dice-solver> calls their methods as soon as it connects.
  ["dice-list", DiceList],
  ["badge-picker", BadgePicker],
  ["dice-solver", DiceSolver],
];

export function defineElements(): void {
  for (const [name, element] of ELEMENTS) {
    if (customElements.get(name) === undefined) {
      customElements.define(name, element);
    }
  }
}

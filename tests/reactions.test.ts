import { expect, it } from "vitest";
import { initialReaction, onError, onStop, onSuccess } from "../src/ui/reactions";

it("cycles through regular stamps in order and wraps", () => {
  let state = initialReaction;
  expect(["a", "b", "c", "d", "e", "f"].map(message => {
    state = onError(state, message);
    return state.stamp;
  })).toEqual([
    "Kar di na galti!", "Dekha aapne laparwahi ka nateeja?", "Dhyan kidhar hai, beta?",
    "Copy check ho gayi, gadbad mil gayi!", "Itni jaldi kya thi?", "Kar di na galti!",
  ]);
});

it("reserves the repeated message for consecutive matches without skipping a phrase", () => {
  const repeat = onError(onError(initialReaction, "x"), "x");
  expect(repeat.stamp).toBe("Phir wahi galti!");
  const changed = onError(repeat, "y");
  expect(changed.stamp).toBe("Dekha aapne laparwahi ka nateeja?");
  expect(onError(changed, "x").stamp).toBe("Dhyan kidhar hai, beta?");
});

it("success and stop break a repeat streak without resetting the cycle", () => {
  const first = onError(initialReaction, "x");
  expect(onSuccess(first).stamp).toBe("Shabash!");
  expect(onStop(first).stamp).toBe("");
  for (const state of [onStop(first), onSuccess(first)]) {
    expect(onError(state, "x").stamp).toBe("Dekha aapne laparwahi ka nateeja?");
  }
});

const phrases = [
  "Kar di na galti!",
  "Dekha aapne laparwahi ka nateeja?",
  "Dhyan kidhar hai, beta?",
  "Copy check ho gayi, gadbad mil gayi!",
  "Itni jaldi kya thi?",
];

export const initialReaction = { index: 0, previousError: "", stamp: "" };
export type Reaction = typeof initialReaction;

export function onError(history: Reaction, message: string): Reaction {
  if (history.previousError === message) {
    return { ...history, stamp: "Phir wahi galti!" };
  }
  return {
    index: (history.index + 1) % phrases.length,
    previousError: message,
    stamp: phrases[history.index],
  };
}

export function onSuccess(history: Reaction): Reaction {
  return { index: history.index, previousError: "", stamp: "Shabash!" };
}

export function onStop(history: Reaction): Reaction {
  return { ...initialReaction, index: history.index };
}

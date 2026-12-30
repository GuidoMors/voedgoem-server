import type { KinState, ResultContent } from "./types";

// Messages that pop up for everybody. All recent ones are kept, so that a new one never replaces one that a player has not seen yet.
const MAX_MESSAGES = 30;

export function showResult(state: KinState, content: ResultContent) {
  const messages = state.resultMessages ??= [];
  messages.push({ id: (messages[messages.length - 1]?.id ?? 0) + 1, ...content });
  if (messages.length > MAX_MESSAGES) messages.shift();
}

import type { KinState } from "./types";

// Influence is a resource only the Hanshu use. It cannot be bartered. (Authority is the resource of the Empire chapter, see empire.ts.)

export const influence = (state: KinState, player: string): number => state.players[player]?.resources.influence ?? 0;

export function gainInfluence(state: KinState, player: string, count = 1) {
  state.players[player].resources.influence = influence(state, player) + count;
}

export function spendInfluence(state: KinState, player: string, count = 1) {
  state.players[player].resources.influence = influence(state, player) - count;
}

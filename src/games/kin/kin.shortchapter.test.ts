import assert from "node:assert/strict";
import { test } from "node:test";
import { kinBotMove } from "./bots";
import { createState, deserialize, dispatch, replay, serialize } from "./engine";
import { kin } from "./index";
import type { Action, KinState } from "./types";

const act = (type: string, id = "p1", extra: Record<string, unknown> = {}): Action =>
  ({ type, actor: { id, username: id, isHost: id === "p1" }, ...extra });
// The actions of each game, to play it again.
const played = new WeakMap<KinState, Action[]>();
const send = (state: KinState, type: string, id = "p1", extra: Record<string, unknown> = {}) => {
  const action = act(type, id, extra);
  assert.equal(dispatch(state, action), null);
  played.set(state, [...(played.get(state) ?? []), action]);
};

function lobby(ids = ["p1", "p2", "p3"]): KinState {
  const state = createState(7);
  for (const id of ids) send(state, "join", id);
  return state;
}

// Plays the setup with random legal moves, until nobody has one left.
function autoplay(state: KinState, until: () => boolean) {
  for (let guard = 0; guard < 2000 && !until(); guard++) {
    const id = state.order.find(player => kinBotMove(state, player));
    if (!id) return;
    const move = kinBotMove(state, id)!;
    send(state, String(move.type), id, move);
  }
}

function atChapter(chapter: string): KinState {
  const state = lobby();
  send(state, "setOptions", "p1", { chapter, leader: "p2" });
  send(state, "start");
  autoplay(state, () => state.world!.step === "chapter");
  assert.equal(state.world!.step, "chapter");
  return state;
}

const view = (state: KinState, id = "p3") => kin.snapshot(state, id, new Set(state.order)) as {
  options: { chapter: string; leader: string | null }; victory: { chapter: string; leader: string | null }; world: { step: string; turn: string | null; play: unknown }
};

test("New Dawn is the default chapter of a short game and has no leader or extra setup step", () => {
  const state = lobby();
  assert.equal(state.options.chapter, "new-dawn");
  send(state, "setOptions", "p1", { leader: "p2" });
  assert.equal(state.options.leader, null);
  send(state, "start");
  autoplay(state, () => !!state.play || state.world!.step === "chapter");
  assert.equal(state.world!.step, "done");
  assert.equal(state.chapter, undefined);
  assert.equal(state.round, 1);
});

test("another chapter needs a leader among the players before the game can start", () => {
  const state = lobby();
  assert.match(dispatch(state, act("setOptions", "p2", { chapter: "empire" })) ?? "", /host/);
  assert.match(dispatch(state, act("setOptions", "p1", { chapter: "machine-age" })) ?? "", /Unknown chapter/);
  send(state, "setOptions", "p1", { chapter: "empire" });
  assert.match(dispatch(state, act("start")) ?? "", /leader/);
  assert.match(dispatch(state, act("setOptions", "p1", { leader: "watcher" })) ?? "", /one of the players/);
  send(state, "setOptions", "p1", { leader: "p3" });
  send(state, "kick", "p1", { userId: "p3" });
  assert.equal(state.options.leader, null);
  assert.match(dispatch(state, act("start")) ?? "", /leader/);
  send(state, "setOptions", "p1", { leader: "p2" });
  kin.kick!(state, "p2");
  assert.equal(state.options.leader, null);
  send(state, "join", "p2");
  send(state, "setOptions", "p1", { leader: "p2" });
  send(state, "setOptions", "p1", { chapter: "new-dawn" });
  assert.equal(state.options.leader, null);
  send(state, "start");
});

test("the chapter and leader only matter in a short game", () => {
  const state = lobby();
  send(state, "setOptions", "p1", { chapter: "empire", mode: "long" });
  send(state, "start");
  autoplay(state, () => !!state.play || state.world!.step === "chapter");
  assert.equal(state.world!.step, "done");
  assert.equal(state.empire, undefined);
});

test("each chapter is handed out in the last setup step, with its leader visible to everybody", () => {
  for (const chapter of ["commonwealth", "kingdom", "empire", "exploration"]) {
    const state = atChapter(chapter);
    assert.equal(state.play, null);
    assert.equal(view(state).victory.chapter, chapter);
    assert.equal(view(state).victory.leader, "p2");
    const court = (id: string) => state.items.filter(item => item.zone === `court:${id}`).map(item => item.def);
    if (chapter === "commonwealth") assert.ok(court("p2").includes("cautious-schemer"));
    if (chapter === "kingdom") {
      assert.ok(court("p2").includes("iron-grip") && court("p2").includes("righteous-ruler"));
      assert.equal(court("p2").filter(def => def === "vassal-treaty").length, 2);
    }
    if (chapter === "empire") assert.equal(state.empire!.queue.filter(id => id === "p2").length, 3);
    if (chapter === "empire" || chapter === "exploration") {
      assert.match(dispatch(state, act("beginChapter")) ?? "", /Finish placing/);
      const placer = view(state).world.turn!;
      assert.ok(kinBotMove(state, placer));
      autoplay(state, () => false);
      assert.equal(state.empire?.placing ?? state.exploration!.placing, false);
    }
    // Everybody can look at the result; the leader or the host starts the first round.
    assert.equal(state.world!.step, "chapter");
    assert.equal(view(state).world.turn, "p2");
    assert.match(dispatch(state, act("beginChapter", "p3")) ?? "", /leader/);
    const saved = deserialize(serialize(state));
    kin.migrate!(saved);
    assert.equal(saved.play, null);
    const items = state.items.length;
    send(state, "beginChapter", "p2");
    assert.equal(state.world!.step, "done");
    assert.equal(state.phase, "playing");
    assert.equal(state.round, 1);
    assert.equal(state.chapter!.current, chapter);
    assert.equal(state.items.length, items, "nothing is handed out twice");
    assert.match(dispatch(state, act("beginChapter")) ?? "", /setup step/);
    send(saved, "beginChapter", "p1");
    assert.equal(serialize(replay(7, played.get(state)!)), serialize(state));
    send(state, "abort");
    assert.equal(state.chapter, undefined);
    assert.deepEqual([state.options.chapter, state.options.leader], [chapter, "p2"]);
  }
});

test("a short game ends with the winner of the chosen chapter", () => {
  const state = atChapter("commonwealth");
  send(state, "beginChapter", "p2");
  state.players.p3.resources.gold = 1000;
  state.commonwealth!.members = [...state.order];
  state.play!.phase = "control";
  state.play!.passes = 0;
  for (let count = 0; count < 3; count++) send(state, "pass", state.play!.turn);
  assert.equal(state.phase, "results");
  assert.equal(state.result!.winner, "p3");
  assert.equal(state.result!.chapter, "commonwealth");
  assert.match(state.result!.reason, /short game/);
});

test("a game with only bots starts the chapter by itself", () => {
  const state = lobby(["bot-1", "bot-2"]);
  send(state, "setOptions", "p1", { chapter: "exploration", leader: "bot-2" });
  send(state, "start");
  autoplay(state, () => !!state.play);
  assert.equal(state.world!.step, "done");
});

test("a saved lobby from before chapters could be chosen plays New Dawn", () => {
  const state = lobby();
  state.options = { mode: "short", testing: false } as KinState["options"];
  kin.migrate!(state);
  assert.deepEqual(state.options, { mode: "short", testing: false, chapter: "new-dawn", leader: null });
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { werewolves } from "./index";

const host = { userId: "host", username: "Host", isHost: true, isAdmin: false };
const context = { connected: new Map([["host", "Host"], ["gm", "GM"]]) };

function playing() {
  const state = werewolves.create();
  state.phase = "playing";
  state.day = 3;
  state.gmId = "gm";
  state.gmName = "GM";
  state.townName = "Test town";
  state.events = ["Private game history"];
  state.privateResults = { host: { secret: true } };
  state.settings.moonCards = true;
  return state;
}

test("lynch result snapshot describes the exact GM-only outcome", () => {
  const cases = [
    { role: "fool" as const, buried: false, judge: false, expected: "Reveal Jester as the Fool" },
    { role: "hunter" as const, buried: false, judge: false, expected: "Trigger the Hunter's death shot" },
    { role: "seer" as const, buried: false, judge: true, expected: "Offer the Judge a reveal" },
    { role: "seer" as const, buried: true, judge: false, expected: "Check faction win conditions" }
  ];
  for (const item of cases) {
    const state = playing();
    state.buried = item.buried;
    state.seats = {
      target: { id: "target", username: "Jester", role: item.role, alive: true, order: 0 },
      ...(item.judge ? { judge: { id: "judge", username: "Judge", role: "judge" as const, alive: true, order: 1 } } : {})
    };
    state.steps = [{ id: "lynch", kind: "lynch-result", phase: "day", day: 3, actorMode: "gm", prompt: "Lynch", targetId: "target", required: true }];
    state.lynchTarget = "target";
    const gm = werewolves.snapshot(state, "gm", new Set()).gmActions as { lynchOutcome: { isFool: boolean; judgeMayIntervene: boolean; roleRevealed: boolean; following: string[] } };
    const player = werewolves.snapshot(state, "target", new Set()).gmActions;
    assert.ok(gm.lynchOutcome.following.includes(item.expected));
    assert.equal(player, undefined);
    if (item.role === "fool") assert.equal(gm.lynchOutcome.isFool, true);
    if (item.judge) assert.equal(gm.lynchOutcome.judgeMayIntervene, true);
    if (item.buried) assert.equal(gm.lynchOutcome.roleRevealed, false);
  }
});

test("lynch voting continues until exactly one player remains unsaved", () => {
  for (const count of [3, 4]) {
    for (const mayorId of ["p0", "p1"]) {
      const state = playing();
      state.seats = Object.fromEntries(Array.from({ length: count }, (_, i) => [
        `p${i}`, { id: `p${i}`, username: `Player ${i}`, order: i, alive: true, role: "seer" as const }
      ]));
      state.mayorId = mayorId;
      state.steps = [{ id: "start", kind: "lynch-start", actorMode: "gm", phase: "day", day: 3, prompt: "Vote" }];
      const gm = { ...host, userId: "gm", isHost: false };
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
      let votes = 0;
      const chain: string[] = [];
      while (state.lynchRemaining.length > 1) {
        const current = state.steps[0];
        chain.push(current.voterId!);
        assert.deepEqual(werewolves.snapshot(state, "p0", new Set()).lynchChain, chain, "everyone sees who spared whom");
        assert.equal(current.kind, "lynch-spare");
        const targetId = state.lynchRemaining.find(id => id !== current.voterId)!;
        const player = { ...host, userId: current.voterId!, isHost: false };
        assert.equal(werewolves.handle(state, player, { type: "select_action", value: { targetId } }, context), "save");
        assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
        votes++;
      }
      assert.equal(votes, count - 1);
      const spared = werewolves.snapshot(state, "p0", new Set()).lynchChain as string[];
      assert.deepEqual(spared.slice(0, -1), chain, "the result still shows the whole chain");
      assert.equal(spared.includes(state.lynchRemaining[0]) && state.lynchRemaining[0] !== chain[0], false);
      assert.equal(state.steps[0].kind, "lynch-result");
      assert.equal(state.steps[0].targetId, state.lynchRemaining[0]);
      assert.equal(state.steps[0].data?.targetId, state.lynchRemaining[0]);
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
      assert.equal(state.lynchTarget, state.lynchRemaining[0]);
      assert.deepEqual(werewolves.snapshot(state, "p0", new Set()).lynchChain, []);
    }
  }
});

test("a lynched Fool reveals publicly, receives a separate victory announcement, and play continues", () => {
  for (const strict of [false, true]) {
    const state = playing();
    state.settings.moonCards = false;
    state.currentMoon = strict ? "strict-sentence" : null;
    state.seats = {
      fool: { id: "fool", username: "Jester", order: 0, alive: true, role: "fool" },
      wolf: { id: "wolf", username: "Wolf", order: 1, alive: true, role: "wise-wolf" },
      mayor: { id: "mayor", username: "Mayor", order: 2, alive: true, role: "seer" }
    };
    state.mayorId = "mayor";
    state.steps = [{ id: "lynch", kind: "lynch-result", phase: "day", day: 3, actorMode: "gm", prompt: "Lynch", targetId: "fool" }];
    const gm = { ...host, userId: "gm", isHost: false };
    const confirm = () => assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    confirm();
    assert.equal(state.steps[0].kind, "fool-reveal");
    assert.equal(state.seats.fool.publiclyRevealed, undefined);
    assert.deepEqual(state.individualWinners, []);
    confirm();
    assert.equal(state.steps[0].kind, "fool-win");
    for (const viewer of ["gm", "mayor", "wolf", "spectator"]) {
      const seats = werewolves.snapshot(state, viewer, new Set()).seats as { id: string; role?: string; publiclyRevealed: boolean }[];
      assert.equal(seats.find(seat => seat.id === "fool")?.role, "fool");
      assert.equal(seats.find(seat => seat.id === "fool")?.publiclyRevealed, true);
    }
    confirm();
    assert.deepEqual(state.individualWinners, ["fool"]);
    assert.equal(state.seats.fool.alive, true);
    assert.equal(state.phase, "playing");
    assert.equal(state.steps.some(step => step.kind === "lynch-kill" || step.kind === "death-reveal"), false);
    assert.equal(state.steps[0].kind, strict ? "day-check-after-first-lynch" : "day-check-after-lynch");
    if (strict) assert.equal(state.steps[1].kind, "strict-sentence-check");
    assert.ok(state.events.some(event => event.includes("Jester, the Fool, wins individually")));
    if (!strict) {
      confirm();
      assert.equal(state.phase, "playing");
      assert.equal(state.seats.fool.publiclyRevealed, true);
    }
  }
});

test("mayor nominations default eligible players to no, including in an existing game", () => {
  const state = playing();
  state.seats = {
    p1: { id: "p1", username: "Alice", role: "seer", alive: true, order: 0 },
    p2: { id: "p2", username: "Bob", role: "wise-wolf", alive: true, order: 1 }
  };
  state.steps = [
    { id: "nominate", kind: "mayor-nominations", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Who runs?", required: true },
    { id: "speeches", kind: "mayor-speeches", actorMode: "gm", phase: "before-first-night", day: 1, prompt: "Speeches" }
  ];
  const gm = { ...host, userId: "gm", isHost: false };
  const player = { ...host, userId: "p1", username: "Alice", isHost: false };
  const snapshot = () => werewolves.snapshot(state, "gm", new Set());
  const gmStep = () => snapshot().currentStep as { submissions: Record<string, { candidate: boolean }> };
  assert.equal(gmStep().submissions.p1.candidate, false);
  assert.equal(gmStep().submissions.p2.candidate, false);
  assert.deepEqual(werewolves.snapshot(state, "p1", new Set()).action, { candidate: false, userId: "p1" });
  assert.equal(werewolves.snapshot(state, "spectator", new Set()).action, null);
  assert.equal(werewolves.snapshot(state, "p2", new Set()).currentStep, null);

  assert.equal(werewolves.handle(state, player, { type: "select_action", value: { candidate: true } }, context), "save");
  assert.equal(gmStep().submissions.p1.candidate, true);
  assert.equal(gmStep().submissions.p2.candidate, false);
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { forUserId: "p1", vote: { candidate: false } } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.deepEqual(state.mayorCandidates, []);
  assert.equal(state.steps[0].kind, "mayor-speeches");
  assert.equal(state.stepHistory?.[0].submissions.p1.candidate, false);
  assert.equal(state.stepHistory?.[0].submissions.p2.candidate, false);
});

test("an explicit yes is elected when the other mayor nominations remain at no", () => {
  const state = playing();
  state.seats = {
    p1: { id: "p1", username: "Alice", role: "seer", alive: true, order: 0 },
    p2: { id: "p2", username: "Bob", role: "wise-wolf", alive: true, order: 1 }
  };
  state.steps = [
    { id: "nominate", kind: "mayor-nominations", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Who runs?", required: true },
    { id: "speeches", kind: "mayor-speeches", actorMode: "gm", phase: "before-first-night", day: 1, prompt: "Speeches" },
    { id: "elect", kind: "mayor-election", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Vote" }
  ];
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { forUserId: "p1", vote: { candidate: true } } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.deepEqual(state.mayorCandidates, ["p1"]);
  assert.equal(state.mayorId, "p1");
  assert.equal(state.stepHistory?.[0].submissions.p2.candidate, false);
});

test("only candidate automatically becomes mayor and skips speeches and election", () => {
  const state = snifferGame(false, false);
  state.seats.p1 = { id: "p1", username: "Alice", role: "seer", alive: true, order: 2 };
  state.seats.p2 = { id: "p2", username: "Bob", role: "wise-wolf", alive: true, order: 3 };
  state.steps = [
    { id: "nominate", kind: "mayor-nominations", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Who runs?", required: true },
    { id: "speeches", kind: "mayor-speeches", actorMode: "gm", phase: "before-first-night", day: 1, prompt: "Speeches" },
    { id: "elect", kind: "mayor-election", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Vote", required: true },
    { id: "town", kind: "town-name", actorMode: "mayor", phase: "before-first-night", day: 1, prompt: "Name", required: true }
  ];
  state.submissions.nominate = {
    sniffer: { candidate: false },
    target: { candidate: false },
    p1: { candidate: true },
    p2: { candidate: false }
  };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.mayorId, "p1");
  assert.deepEqual(state.mayorCandidates, ["p1"]);
  assert.equal(state.steps.some(step => step.kind === "mayor-speeches"), false);
  assert.equal(state.steps.some(step => step.kind === "mayor-election"), false);
  assert.equal(state.steps[0].kind, "town-name");
});

test("multiple mayor candidates keep speeches and election", () => {
  const state = snifferGame(false, false);
  state.mayorId = null;
  state.seats.p1 = { id: "p1", username: "Alice", role: "seer", alive: true, order: 2 };
  state.seats.p2 = { id: "p2", username: "Bob", role: "wise-wolf", alive: true, order: 3 };
  state.steps = [
    { id: "nominate", kind: "mayor-nominations", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Who runs?", required: true },
    { id: "speeches", kind: "mayor-speeches", actorMode: "gm", phase: "before-first-night", day: 1, prompt: "Speeches" },
    { id: "elect", kind: "mayor-election", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Vote", required: true }
  ];
  state.submissions.nominate = {
    sniffer: { candidate: true },
    target: { candidate: false },
    p1: { candidate: true },
    p2: { candidate: false }
  };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.mayorId, null);
  assert.deepEqual(state.mayorCandidates, ["sniffer", "p1"]);
  assert.equal(state.steps[0].kind, "mayor-speeches");
  const sniffer = state.seats.sniffer.username;
  assert.ok(state.events.includes(`Players run for mayor: ${state.seats.sniffer.order < state.seats.p1.order ? `${sniffer}, Alice` : `Alice, ${sniffer}`}`));
});

test("a victorious Fool mayor must appoint another active player during the victory step", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "fool";
  state.mayorId = "sniffer";
  state.steps = [{ id: "lynch", kind: "lynch-result", phase: "day", day: 3, actorMode: "gm", prompt: "Lynch", targetId: "sniffer" }];
  const gm = { ...host, userId: "gm", isHost: false };
  const fool = { ...host, userId: "sniffer", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "fool-win");
  assert.equal(werewolves.snapshot(state, "sniffer", new Set()).canAct, true);
  assert.equal(typeof werewolves.handle(state, gm, { type: "confirm_step" }, context), "object");
  assert.deepEqual(werewolves.handle(state, fool, { type: "select_action", value: { targetId: "sniffer" } }, context), { error: "You must choose another player." });
  assert.equal(werewolves.handle(state, fool, { type: "select_action", value: { targetId: "target" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.mayorId, "target");
  assert.equal(state.seats.sniffer.alive, true);
  assert.ok(state.individualWinners.includes("sniffer"));
  const seat = (werewolves.snapshot(state, "target", new Set()).seats as { id: string; alive: boolean; inactive: boolean }[])
    .find(player => player.id === "sniffer");
  assert.equal(seat?.alive, false);
  assert.equal(seat?.inactive, true);
});

test("victorious Fools are out of play and cannot be targeted, vote, or die", () => {
  const state = snifferGame(false, false);
  state.seats.fool = { id: "fool", username: "Fool", role: "fool", alive: true, publiclyRevealed: true, order: 3 };
  state.individualWinners = ["fool"];
  const gm = { ...host, userId: "gm", isHost: false };
  const snapshot = werewolves.snapshot(state, "fool", new Set());
  const seats = snapshot.seats as { id: string; alive: boolean; inactive: boolean }[];
  assert.deepEqual(seats.find(player => player.id === "fool")?.alive, false);
  assert.equal(seats.find(player => player.id === "fool")?.inactive, true);
  for (const kind of ["wolf-target", "old-knight-target", "guard-check", "seer-check", "sniffer-check",
    "little-girl-check", "hunter-shot", "big-bad-wolf", "silence-target", "new-mayor",
    "executioner-tie", "lynch-result", "wolfchild-target", "aid-target", "ghost-choice"]) {
    state.steps = [{ id: "ability", kind, actorMode: "role", actorId: "sniffer", role: "sniffer", phase: "night", day: 3, prompt: "Choose", data: { candidates: ["fool"] } }];
    const before = structuredClone(state);
    assert.deepEqual(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "fool" } }, context),
      { error: "The victorious Fool is out of play and cannot be targeted." });
    assert.deepEqual(state, before);
  }
  for (const value of [
    { targetIds: ["fool", "target"] }, { usePoison: true, poisonTarget: "fool" },
    { usePotion: true, saveTarget: "fool" }
  ]) {
    state.steps = [{ id: "multi", kind: "alchemist-actions", actorMode: "role", actorId: "sniffer", phase: "night", day: 3, prompt: "Choose" }];
    assert.deepEqual(werewolves.handle(state, gm, { type: "gm_action", value }, context),
      { error: "The victorious Fool is out of play and cannot be targeted." });
  }
  state.steps = [{ id: "start", kind: "lynch-start", actorMode: "gm", phase: "day", day: 3, prompt: "Vote" }];
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.lynchRemaining.includes("fool"), false);
  assert.equal(werewolves.snapshot(state, "fool", new Set()).canAct, false);
  state.steps = [{ id: "death", kind: "death-reveal", actorMode: "gm", phase: "day", day: 3, prompt: "Death", targetId: "fool", data: { reason: "heartbreak" } }];
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.seats.fool.alive, true);
  assert.equal(state.deaths.length, 0);
  state.seats.child = { id: "child", username: "Child", role: "wolfchild", alive: true, order: 4 };
  state.wolfchildTarget = "fool";
  assert.equal((werewolves.snapshot(state, "child", new Set()).viewer as { faction: string }).faction, "werewolf");
});

test("Werewolf faction victory includes dead wolves and converted Wolfchildren in results and match records", () => {
  const state = playing();
  state.seats = {
    wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 0 },
    deadWolf: { id: "deadWolf", username: "Dead wolf", role: "sniffer", alive: false, order: 1 },
    child: { id: "child", username: "Child", role: "wolfchild", alive: false, order: 2 },
    villager: { id: "villager", username: "Villager", role: "seer", alive: false, order: 3 },
    fool: { id: "fool", username: "Fool", role: "fool", alive: true, order: 4 }
  };
  state.mayorId = "wolf";
  state.wolfchildTarget = "villager";
  state.steps = [{ id: "check", kind: "day-check", phase: "day", day: 3, actorMode: "gm", prompt: "Check" }];
  assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
  assert.equal(state.winner, "werewolves");
  assert.deepEqual([...state.winners].sort(), ["child", "deadWolf", "wolf"]);
  const results = werewolves.snapshot(state, "gm", new Set()).results as { id: string; won: boolean }[];
  assert.deepEqual(results.filter(player => player.won).map(player => player.id).sort(), ["child", "deadWolf", "wolf"]);
  const record = werewolves.takeResult?.(state);
  assert.deepEqual(record?.players.filter(player => player.won).map(player => player.userId).sort(), ["child", "deadWolf", "wolf"]);
});

test("Wolfchild wins with the faction they belonged to at death, not their target's later status", () => {
  for (const converted of [false, true]) {
    for (const winner of ["villagers", "werewolves"] as const) {
      const state = playing();
      state.seats = {
        child: { id: "child", username: "Child", role: "wolfchild", alive: true, order: 0 },
        target: { id: "target", username: "Target", role: "guard", alive: !converted, order: 1 },
        wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 2 },
        mayor: { id: "mayor", username: "Mayor", role: "seer", alive: true, order: 3 }
      };
      state.mayorId = "mayor";
      state.wolfchildTarget = "target";
      if (converted) state.deaths.push({ userId: "target", reason: "lynching", order: 0 });
      state.steps = [{ id: "death", kind: "death-reveal", phase: "day", day: 3, actorMode: "gm", prompt: "Death", targetId: "child", data: { reason: "lynching" } }];
      const gm = { ...host, userId: "gm", isHost: false };
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
      assert.equal(state.deaths.find(death => death.userId === "child")?.factionAtDeath, converted ? "werewolf" : "villager");
      state.seats.target.alive = false;
      if (!converted) state.deaths.push({ userId: "target", reason: "lynching", order: state.deaths.length });
      assert.equal((werewolves.snapshot(state, "child", new Set()).viewer as { faction: string }).faction, converted ? "werewolf" : "villager");
      state.seats.wolf.alive = winner === "werewolves";
      state.seats.mayor.alive = winner === "villagers";
      state.mayorId = winner === "villagers" ? "mayor" : "wolf";
      state.steps = [{ id: "check", kind: "day-check", phase: "day", day: 3, actorMode: "gm", prompt: "Check" }];
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
      assert.equal(state.winner, winner);
      assert.equal(state.winners.includes("child"), converted === (winner === "werewolves"));
      assert.equal(werewolves.takeResult?.(state)?.players.find(player => player.userId === "child")?.won, converted === (winner === "werewolves"));
      const legacy = structuredClone(state);
      delete legacy.deaths.find(death => death.userId === "child")!.factionAtDeath;
      assert.equal((werewolves.snapshot(legacy, "child", new Set()).viewer as { faction: string }).faction, converted ? "werewolf" : "villager");
    }
  }
});

test("undrafted pool roles receive GM-only no-op night steps; excluded and publicly dead roles do not", () => {
  const state = playing();
  state.settings.rolePool = ["wise-wolf", "seer", "cupido", "wolfchild", "old-knight", "guard", "sniffer", "throatcutter", "alchemist", "little-girl"];
  state.seats = {
    wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 0 },
    seer: { id: "seer", username: "Seer", role: "seer", alive: false, publiclyRevealed: true, order: 1 },
    mayor: { id: "mayor", username: "Mayor", role: "elder", alive: true, order: 2 }
  };
  state.mayorId = "mayor";
  state.steps = [{ id: "name", kind: "town-name", phase: "before-first-night", day: 1, actorMode: "mayor", prompt: "Name", required: true }];
  state.submissions.name = { mayor: { name: "Pretend town" } };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "go-to-sleep");
  const pretend = state.steps.filter(step => step.kind === "pretend-role");
  assert.deepEqual(pretend.map(step => step.role), ["cupido", "wolfchild", "old-knight", "guard", "sniffer", "throatcutter", "alchemist", "little-girl"]);
  assert.equal(state.steps.some(step => step.role === "seer"), false);
  for (const step of pretend) {
    assert.equal(step.actorMode, "gm");
    assert.equal(step.required, undefined);
    assert.match(step.prompt, /Pretend/);
    state.steps = [step, { id: "next", kind: "discussion", actorMode: "gm", phase: "day", day: 1, prompt: "Next" }];
    for (const viewer of ["wolf", "mayor", "spectator"]) {
      const snapshot = werewolves.snapshot(state, viewer, new Set());
      assert.equal(snapshot.canAct, false);
      assert.equal(snapshot.privatePrompt, null);
      assert.equal(snapshot.currentStep, null);
      assert.equal(JSON.stringify(snapshot.publicStep).includes("Pretend"), false);
    }
    const before = structuredClone(state);
    assert.deepEqual(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "mayor" } }, context),
      { error: "Pretend steps have no choices. Confirm the step to continue." });
    assert.deepEqual(state, before);
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps[0].id, "next");
    assert.deepEqual(state.actions, before.actions);
    assert.deepEqual(state.privateResults, before.privateResults);
    assert.deepEqual(state.night, before.night);
    assert.deepEqual(state.events, before.events);
    assert.deepEqual(state.seats, before.seats);
  }
});

test("undrafted daytime Bearman and Judge steps are pretend only; the Big Bad Wolf never gets one", () => {
  const state = snifferGame(false, false);
  state.settings.moonCards = false;
  state.settings.rolePool = ["sniffer", "seer", "bearman", "big-bad-wolf", "judge"];
  const gm = { ...host, userId: "gm", isHost: false };
  state.steps = [
    { id: "wake", kind: "dawn", phase: "day", day: 3, actorMode: "gm", prompt: "Wake up" },
    { id: "dawn", kind: "night-deaths", phase: "day", day: 3, actorMode: "gm", prompt: "Dawn" }
  ];
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "pretend-role");
  assert.equal(state.steps[0].role, "bearman");
  assert.equal(state.steps[1].kind, "night-deaths");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.deepEqual(state.steps.filter(step => step.kind === "pretend-role").map(step => step.role), []);
  werewolves.migrate?.(state);
  assert.deepEqual(state.steps.filter(step => step.kind === "pretend-role").map(step => step.role), []);
  state.steps = [{ id: "lynch", kind: "lynch-result", phase: "day", day: 3, actorMode: "gm", prompt: "Lynch", targetId: "target" }];
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "pretend-role");
  assert.equal(state.steps[0].role, "judge");
  assert.equal(state.steps[1].kind, "lynch-kill");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "lynch-kill");
  assert.equal(state.seats.target.alive, true);
});

test("Big Bad Wolf stays inactive until it has an explicit pass or target", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "big-bad-wolf";
  state.seats.sniffer.alive = true;
  state.bigBadUsed = false;
  const gm = { ...host, userId: "gm", isHost: false };

  state.steps = [{ id: "bbw-empty", kind: "big-bad-wolf", phase: "day", day: 3, actorMode: "role", role: "big-bad-wolf", actorId: "sniffer", prompt: "Choose", optional: true }];
  state.submissions = { "bbw-empty": { sniffer: {} } };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.bigBadUsed, false);
  assert.equal(state.seats.sniffer.publiclyRevealed, undefined);
  assert.equal(state.steps.some(step => step.kind === "death-reveal"), false);

  state.steps = [{ id: "bbw-target", kind: "big-bad-wolf", phase: "day", day: 3, actorMode: "role", role: "big-bad-wolf", actorId: "sniffer", prompt: "Choose", optional: true }];
  state.submissions = { "bbw-target": { sniffer: { targetId: "target" } } };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.bigBadUsed, true);
  assert.equal(state.seats.sniffer.publiclyRevealed, true);
  assert.equal(state.steps.some(step => step.kind === "death-reveal" && step.targetId === "target"), true);
});

test("Big Bad Wolf KILL reveals them publicly, then adds a kill step", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "big-bad-wolf";
  state.seats.sniffer.alive = true;
  state.bigBadUsed = false;
  const gm = { ...host, userId: "gm", isHost: false };
  const wolf = { ...host, userId: "sniffer", isHost: false };

  state.steps = [{ id: "bbw-pass", kind: "big-bad-wolf", phase: "day", day: 3, actorMode: "role", role: "big-bad-wolf", actorId: "sniffer", prompt: "Choose", optional: true }];
  state.submissions = {};
  assert.equal(werewolves.handle(state, wolf, { type: "select_action", value: { pass: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.bigBadUsed, false);
  assert.equal(state.seats.sniffer.publiclyRevealed, undefined);
  assert.equal(state.steps.some(step => step.kind === "big-bad-wolf-kill"), false);

  state.steps = [{ id: "bbw-kill", kind: "big-bad-wolf", phase: "day", day: 3, actorMode: "role", role: "big-bad-wolf", actorId: "sniffer", prompt: "Choose", optional: true }];
  state.submissions = {};
  assert.equal(werewolves.handle(state, wolf, { type: "select_action", value: { kill: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.bigBadUsed, true);
  assert.equal(state.seats.sniffer.publiclyRevealed, true);
  assert.ok(state.events.some(event => event.includes("reveals themselves as the Big Bad Wolf")));
  const killStep = state.steps[0];
  assert.equal(killStep.kind, "big-bad-wolf-kill");
  assert.equal(killStep.actorId, "sniffer");
  assert.equal(state.steps.some(step => step.kind === "death-reveal"), false);

  assert.deepEqual(werewolves.handle(state, wolf, { type: "select_action", value: { targetId: "sniffer" } }, context), { error: "You must choose another player." });
  assert.equal(werewolves.handle(state, wolf, { type: "select_action", value: { targetId: "target" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps.some(step => step.kind === "death-reveal" && step.targetId === "target"), true);
  assert.equal(state.steps.some(step => step.kind === "day-check-after-big-bad"), true);
});

test("pretend scheduling repeats nightly for undrafted and secretly dead pool roles and never repeats first-night choices", () => {
  for (const status of ["undrafted", "excluded", "dead", "secretly-dead"] as const) {
    const state = playing();
    state.settings.rolePool = ["seer", "wise-wolf", "cupido", "wolfchild", ...(status === "excluded" ? [] : ["guard" as const])];
    state.seats = {
      mayor: { id: "mayor", username: "Mayor", role: "seer", alive: true, order: 0 }
    };
    if (status === "dead" || status === "secretly-dead") state.seats.guard = { id: "guard", username: "Guard", role: "guard", alive: false, publiclyRevealed: status === "dead", order: 1 };
    state.mayorId = "mayor";
    state.steps = [{ id: "end", kind: "day-end", phase: "day", day: 3, actorMode: "gm", prompt: "End" }];
    const gm = { ...host, userId: "gm", isHost: false };
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps.some(step => step.role === "guard"), status === "undrafted" || status === "secretly-dead");
    assert.equal(state.steps.some(step => step.role === "cupido" || step.role === "wolfchild"), false);
    assert.equal(state.steps.some(step => step.kind === "seer-check"), true);
    assert.equal(state.steps.some(step => step.kind === "pretend-role" && step.role === "wise-wolf"), true);
    assert.equal(state.steps.some(step => step.kind === "wolf-target"), false);
  }
});

test("Throatcutter only targets Villagers, including Wolfchild before conversion, on every recording path", () => {
  for (const converted of [false, true]) {
    const state = playing();
    state.seats = {
      cutter: { id: "cutter", username: "Cutter", role: "throatcutter", alive: true, order: 0 },
      wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 1 },
      child: { id: "child", username: "Child", role: "wolfchild", alive: true, order: 2 },
      target: { id: "target", username: "Target", role: "seer", alive: !converted, order: 3 },
      guard: { id: "guard", username: "Guard", role: "guard", alive: true, order: 4 },
      fool: { id: "fool", username: "Fool", role: "fool", alive: true, order: 5 }
    };
    state.mayorId = "guard";
    state.wolfchildTarget = "target";
    state.steps = [{ id: "silence", kind: "silence-target", phase: "night", day: 3, actorMode: "role", role: "throatcutter", actorId: "cutter", prompt: "Silence", optional: true }];
    const gm = { ...host, userId: "gm", isHost: false };
    const cutter = { ...host, userId: "cutter", isHost: false };
    const expected = converted ? ["guard"] : ["child", "target", "guard"];
    const own = werewolves.snapshot(state, "cutter", new Set());
    assert.deepEqual((own.privatePrompt as { data: { eligibleTargetIds: string[] } }).data.eligibleTargetIds, expected);
    assert.deepEqual((werewolves.snapshot(state, "gm", new Set()).currentStep as { data: { eligibleTargetIds: string[] } }).data.eligibleTargetIds, expected);
    assert.equal(werewolves.snapshot(state, "wolf", new Set()).privatePrompt, null);
    for (const targetId of ["cutter", "wolf", "fool", ...(converted ? ["child"] : [])]) {
      for (const actor of [gm, cutter]) {
        const before = structuredClone(state);
        assert.deepEqual(werewolves.handle(state, actor, { type: actor === gm ? "gm_action" : "select_action", value: { targetId } }, context),
          { error: "The Throatcutter can only target Villager-aligned players." });
        assert.deepEqual(state, before);
      }
      state.overrides.silence = { targetId };
      assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context),
        { error: "The Throatcutter can only target Villager-aligned players." });
      delete state.overrides.silence;
    }
    assert.equal(werewolves.handle(state, cutter, { type: "select_action", value: { targetId: converted ? "guard" : "child" } }, context), "save");
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.silencedId, converted ? "guard" : "child");
    assert.equal(state.throatcutterUsed, true);
  }
});

test("Throatcutter can still pass without using their ability", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "throatcutter";
  state.steps[0] = { ...state.steps[0], kind: "silence-target", role: "throatcutter", optional: true };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { pass: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.throatcutterUsed, false);
  assert.equal(state.silencedId, null);
});

test("Throatcutter victim is private and must privately acknowledge the result", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "throatcutter";
  state.steps = [
    { id: "cut", kind: "silence-target", phase: "night", day: 3, actorMode: "role", role: "throatcutter", actorId: "sniffer", prompt: "Choose" },
    { id: "wake", kind: "dawn", phase: "day", day: 3, actorMode: "gm", prompt: "Wake up" },
    { id: "dawn", kind: "night-deaths", phase: "day", day: 3, actorMode: "gm", prompt: "Dawn" }
  ];
  state.submissions = { cut: { sniffer: { targetId: "target" } } };
  const gm = { ...host, userId: "gm", isHost: false };
  const targetSeat = (viewer: string) => (werewolves.snapshot(state, viewer, new Set()).seats as { id: string; silenced: boolean; throatCut: boolean }[]).find(player => player.id === "target")!;
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "throatcutter-result");
  assert.equal(state.steps[1].kind, "dawn");
  assert.equal(state.steps[2].kind, "night-deaths");
  assert.match(state.steps[0].prompt, /privately|throat/i);
  assert.equal(targetSeat("spectator").silenced, false);
  assert.equal(targetSeat("gm").throatCut, false);
  werewolves.migrate?.(state);
  werewolves.migrate?.(state);
  assert.equal(state.steps.filter(step => step.kind === "throatcutter-result").length, 1);
  assert.equal(werewolves.handle(state, { ...host, userId: "target", isHost: false }, { type: "select_action", value: { acknowledged: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "dawn");
  for (const viewer of ["gm", "sniffer", "target"]) {
    assert.equal(targetSeat(viewer).silenced, true);
    assert.equal(targetSeat(viewer).throatCut, true);
  }
  assert.equal(targetSeat("spectator").silenced, false);
  assert.equal(targetSeat("spectator").throatCut, false);
  assert.equal(state.events.some(event => /throat cut|throatcut/i.test(event)), false);
  state.steps = [{ id: "end", kind: "day-end", phase: "day", day: 3, actorMode: "gm", prompt: "End" }];
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(targetSeat("spectator").throatCut, false);
  assert.equal(targetSeat("spectator").silenced, false);
  assert.equal(state.steps.some(step => step.kind === "throatcutter-result"), false);
});

test("rewinding undoes everything after a step and leaves it waiting with its choice", () => {
  const state = snifferGame(false, false);
  const gm = { ...host, userId: "gm", isHost: false };
  const send = (message: Record<string, unknown>, actor = gm) => werewolves.handle(state, actor, message, context);
  state.seats.sniffer.role = "throatcutter";
  state.seats.alt = { id: "alt", username: "Alt", role: "seer", alive: true, order: 4 };
  state.steps = [
    { id: "sleep", kind: "go-to-sleep", phase: "night", day: 3, actorMode: "gm", prompt: "Sleep" },
    { id: "cut", kind: "silence-target", phase: "night", day: 3, actorMode: "role", role: "throatcutter", actorId: "sniffer", prompt: "Choose", optional: true },
    { id: "wake", kind: "dawn", phase: "day", day: 3, actorMode: "gm", prompt: "Wake up" },
    { id: "deaths", kind: "night-deaths", phase: "day", day: 3, actorMode: "gm", prompt: "Deaths" }
  ];
  assert.equal(send({ type: "confirm_step" }), "save");
  assert.equal(send({ type: "gm_action", value: { targetId: "target" } }), "save");
  const atCut = structuredClone(state);
  assert.equal(send({ type: "confirm_step" }), "save");
  assert.equal(state.silencedId, "target");
  (state as unknown as Record<string, unknown>).addedLater = true;

  assert.equal(send({ type: "rewind", historyStepId: "cut" }, { ...host, userId: "target", isHost: false }), "ignore");
  assert.deepEqual(send({ type: "rewind", historyStepId: "nope" }), { error: "That step is not available." });
  assert.equal(send({ type: "rewind", historyStepId: "cut" }), "save");
  assert.deepEqual(state, atCut);

  assert.equal(send({ type: "gm_action", value: { targetId: "alt" } }), "save");
  assert.equal(send({ type: "confirm_step" }), "save");
  assert.equal(state.silencedId, "alt");
  assert.equal(state.steps.filter(step => step.kind === "throatcutter-result").length, 1);
});

test("only steps of the current and previous day can be rewound", () => {
  const state = snifferGame(false, false);
  const gm = { ...host, userId: "gm", isHost: false };
  const { stepHistory: _history, ...rest } = state;
  const entry = (day: number) => ({
    step: { id: `old-${day}`, kind: "discussion", phase: "day" as const, day, actorMode: "gm" as const, prompt: "Talk" },
    submissions: {}, override: null, chosen: null, names: {}, before: structuredClone(rest)
  });
  state.stepHistory = [entry(state.day - 2), entry(state.day - 1), entry(state.day)] as never;
  werewolves.migrate?.(state);
  const history = werewolves.snapshot(state, "gm", new Set()).stepHistory as { canRewind: boolean }[];
  assert.deepEqual(history.map(item => item.canRewind), [false, true, true]);
  assert.deepEqual(werewolves.handle(state, gm, { type: "rewind", historyStepId: `old-${state.day - 2}` }, context),
    { error: "You can only go back to steps of the current and previous day." });
});

test("a Throatcutter's victim never receives the cutter's identity, also in saved games", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "throatcutter";
  state.privateResults = { target: { "throatcutter-result": { targetId: "target", cutterId: "sniffer" } } };
  state.steps = [{ id: "result", kind: "throatcutter-result", phase: "night", day: 3, actorMode: "role", actorId: "target", prompt: "Cut", data: { targetId: "target", cutterId: "sniffer" } }];
  werewolves.migrate?.(state);
  const own = werewolves.snapshot(state, "target", new Set());
  assert.equal(JSON.stringify([own.privateResults, own.privatePrompt]).includes("cutterId"), false);
});

test("nobody can be kicked while a game is running", () => {
  const state = playing();
  for (const id of ["gm", ...Object.keys(state.seats)]) assert.equal(werewolves.kick!(state, id), false);
  assert.ok(state.gmId);
});

test("a no to skipping the lynch leaves exactly one lynch", () => {
  const state = snifferGame(false, false);
  const gm = { ...host, userId: "gm", isHost: false };
  state.steps = [
    { id: "skip", kind: "skip-vote", phase: "day", day: 3, actorMode: "living", prompt: "Skip?", required: true },
    { id: "lynch", kind: "lynch-start", phase: "day", day: 3, actorMode: "gm", prompt: "Begin" }
  ];
  for (const player of Object.values(state.seats)) if (player.alive) {
    assert.equal(werewolves.handle(state, { ...host, userId: player.id, isHost: false }, { type: "select_action", value: { skip: false } }, context), "save");
  }
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.deepEqual(state.steps.map(step => step.kind), ["lynch-start"]);
});

test("with two players left the mayor is spared", () => {
  for (const mayorId of ["p0", "p1"]) {
    const state = playing();
    state.seats = Object.fromEntries(["p0", "p1"].map((id, order) => [id, { id, username: id, order, alive: true, role: "seer" as const }]));
    state.mayorId = mayorId;
    state.steps = [{ id: "start", kind: "lynch-start", actorMode: "gm", phase: "day", day: 3, prompt: "Vote" }];
    assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps[0].kind, "lynch-result");
    assert.equal(state.steps[0].targetId, mayorId === "p0" ? "p1" : "p0");
  }
});

test("an absent player can become mayor only when nobody else is left", () => {
  const state = snifferGame(false, false);
  const gm = { ...host, userId: "gm", isHost: false };
  for (const player of Object.values(state.seats)) player.alive = ["target", "sniffer"].includes(player.id);
  state.absentId = "target";
  state.absentThroughNight = 99;
  state.steps = [{ id: "mayor", kind: "new-mayor", phase: "day", day: 3, actorMode: "gm", prompt: "Mayor", required: true }];
  const choose = () => werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "target" } }, context);
  assert.equal(typeof choose(), "object");
  state.seats.sniffer.alive = false;
  assert.equal(choose(), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.mayorId, "target");
});

test("the Big Bad Wolf's step looks like the discussion to everyone else", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "big-bad-wolf";
  state.steps = [{ id: "talk", kind: "discussion", phase: "day", day: 3, actorMode: "gm", prompt: "Talk" }];
  const seen = () => werewolves.snapshot(state, "target", new Set());
  const { id: _first, ...discussion } = seen().publicStep as Record<string, unknown>;
  state.steps = [{ id: "bbw", kind: "big-bad-wolf", phase: "day", day: 3, actorMode: "role", role: "big-bad-wolf", actorId: "sniffer", prompt: "Choose", optional: true }];
  const { id: _second, ...hidden } = seen().publicStep as Record<string, unknown>;
  assert.deepEqual(hidden, discussion);
  assert.equal(JSON.stringify(seen().publicStep).includes("ig Bad"), false);
  assert.equal(seen().privatePrompt, null);
});

test("an absent player's role gets a pretend step unless their role is public", () => {
  const night = (absentId: string, revealed = false) => {
    const state = playing();
    state.settings.rolePool = ["seer", "guard", "wise-wolf", "villager"];
    state.seats = Object.fromEntries((["seer", "guard", "wise-wolf", "villager"] as const).map((role, order) =>
      [role, { id: role, username: role, role, alive: true, order, publiclyRevealed: revealed && role === absentId }]));
    state.mayorId = "villager";
    state.absentId = absentId;
    state.absentThroughNight = state.day;
    state.steps = [{ id: "end", kind: "day-end", phase: "day", day: state.day, actorMode: "gm", prompt: "End" }];
    assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
    return state.steps;
  };
  const kinds = (steps: { kind: string }[]) => steps.map(step => step.kind);
  const seerAway = night("seer");
  assert.deepEqual(kinds(seerAway), ["go-to-sleep", "guard-check", "pretend-role", "wolf-target", "dawn", "night-deaths"]);
  assert.equal(seerAway[2].role, "seer");
  assert.match(seerAway[2].prompt, /is away/);
  assert.deepEqual(kinds(night("seer", true)), ["go-to-sleep", "guard-check", "wolf-target", "dawn", "night-deaths"]);
  const wolfAway = night("wise-wolf");
  assert.deepEqual(kinds(wolfAway), ["go-to-sleep", "guard-check", "seer-check", "pretend-role", "dawn", "night-deaths"]);
  assert.match(wolfAway[3].prompt, /Werewolves are away/);
});

test("a role with nobody left to choose does not block the game", () => {
  for (const [kind, role] of [["old-knight-target", "old-knight"], ["guard-check", "guard"], ["seer-check", "seer"], ["little-girl-check", "little-girl"], ["big-bad-wolf-kill", "big-bad-wolf"]] as const) {
    const state = playing();
    state.seats = {
      actor: { id: "actor", username: "Actor", role, alive: true, order: 0 },
      away: { id: "away", username: "Away", role: "villager", alive: true, order: 1 }
    };
    state.mayorId = "actor";
    state.steps = [
      { id: "choice", kind, phase: "night", day: state.day, actorMode: "role", role, actorId: "actor", prompt: "Choose", required: true },
      { id: "next", kind: "dawn", phase: "day", day: state.day, actorMode: "gm", prompt: "Next" }
    ];
    const confirm = () => werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context);
    assert.equal(typeof confirm(), "object", "someone can be chosen, so a choice is required");
    state.absentId = "away";
    state.absentThroughNight = state.day;
    assert.equal((werewolves.snapshot(state, "gm", new Set()).currentStep as { optional?: boolean }).optional, true);
    assert.equal(confirm(), "save", kind);
    assert.equal(state.steps[0].id, "next", kind);
  }
});

test("lost Villager powers are skipped instead of pretended", () => {
  const state = playing();
  state.settings.rolePool = ["seer", "guard", "wise-wolf", "bearman"];
  state.villagerAbilitiesLost = true;
  state.seats = {
    seer: { id: "seer", username: "Seer", role: "seer", alive: true, order: 0 },
    wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 1 }
  };
  state.mayorId = "seer";
  state.steps = [{ id: "end", kind: "day-end", phase: "day", day: 3, actorMode: "gm", prompt: "End" }];
  assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
  assert.deepEqual(state.steps.map(step => step.kind), ["go-to-sleep", "wolf-target", "dawn", "night-deaths"]);
});

test("pending older games gain private Throatcutter acknowledgement but passes do not", () => {
  for (const cut of [false, true]) {
    const state = snifferGame(false, false);
    state.steps = [{ id: "dawn", kind: "night-deaths", phase: "day", day: 3, actorMode: "gm", prompt: "Dawn" }];
    if (cut) {
      state.silencedId = "target";
      state.actions.silence = { targetId: "target", day: 3 };
    }
    werewolves.migrate?.(state);
    assert.equal(state.steps[0].kind, cut ? "throatcutter-result" : "dawn");
    assert.deepEqual(state.steps.slice(-2).map(step => step.kind), ["dawn", "night-deaths"]);
  }
});

test("Cupido's confirmed assignment immediately wakes both lovers privately before the next night step", () => {
  const state = snifferGame(true, false);
  state.seats.cupido = { id: "cupido", username: "Cupido", role: "cupido", alive: true, order: 2 };
  state.steps.unshift({ id: "love", kind: "lovers", phase: "night", day: 3, actorMode: "role", role: "cupido", actorId: "cupido", required: true, prompt: "Choose lovers" });
  state.submissions.love = { cupido: { targetIds: ["sniffer", "target"] } };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "lovers-meet");
  assert.equal(state.steps[1].kind, "sniffer-check");
  for (const id of ["sniffer", "target"]) {
    const snapshot = werewolves.snapshot(state, id, new Set());
    assert.equal((snapshot.privatePrompt as { kind: string }).kind, "lovers-meet");
    assert.deepEqual(snapshot.lovers, ["sniffer", "target"]);
    assert.equal(snapshot.canAct, true);
  }
  for (const id of ["cupido", "spectator"]) {
    const snapshot = werewolves.snapshot(state, id, new Set());
    assert.equal(snapshot.privatePrompt, null);
    assert.equal(snapshot.lovers, null);
    assert.equal((snapshot.publicStep as { kind: string }).kind, "night");
  }
  assert.ok("error" in (werewolves.handle(state, gm, { type: "confirm_step" }, context) as object));
  for (const id of ["sniffer", "target"]) {
    assert.equal(werewolves.handle(state, { ...host, userId: id, isHost: false }, { type: "select_action", value: { acknowledged: true } }, context), "save");
  }
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "sniffer-check");
  assert.deepEqual(state.lovers, ["sniffer", "target"]);
});

test("Wolfchild assignment privately wakes the imitated player and requires shared acknowledgement", () => {
  const state = snifferGame(true, false);
  state.seats.sniffer.role = "wolfchild";
  state.steps[0] = { ...state.steps[0], kind: "wolfchild-target", role: "wolfchild" };
  const gm = { ...host, userId: "gm", isHost: false };
  const target = { ...host, userId: "target", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "feeling-watched");
  assert.equal(state.steps[0].actorId, "target");
  const own = werewolves.snapshot(state, "target", new Set());
  assert.equal(own.canAct, true);
  assert.equal((own.privatePrompt as { kind: string }).kind, "feeling-watched");
  assert.equal(own.wolfchildTarget, "target");
  assert.equal(JSON.stringify(own.privatePrompt).includes("sniffer"), false);
  assert.equal(werewolves.snapshot(state, "sniffer", new Set()).canAct, false);
  assert.equal(werewolves.snapshot(state, "sniffer", new Set()).privatePrompt, null);
  const stranger = werewolves.snapshot(state, "spectator", new Set());
  assert.equal(stranger.privatePrompt, null);
  assert.equal(stranger.wolfchildTarget, null);
  assert.equal((stranger.publicStep as { kind: string }).kind, "night");
  const before = structuredClone(state);
  assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Wait for the player to confirm seeing the result." });
  assert.deepEqual(state, before);
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { acknowledged: true } }, context), "save");
  assert.deepEqual(werewolves.snapshot(state, "target", new Set()).action, { acknowledged: true });
  assert.equal(werewolves.handle(state, target, { type: "select_action", value: { acknowledged: false } }, context), "save");
  assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Wait for the player to confirm seeing the result." });
  assert.equal(werewolves.handle(state, target, { type: "select_action", value: { acknowledged: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "wolf-target");
  assert.equal(werewolves.snapshot(state, "target", new Set()).wolfchildTarget, "target");
  state.seats.sniffer.alive = false;
  assert.equal(werewolves.snapshot(state, "target", new Set()).wolfchildTarget, null);
  assert.equal(werewolves.snapshot(state, "gm", new Set()).wolfchildTarget, "target");
});

test("the host can exit an active Werewolves game, clearing match data and preserving settings", () => {
  const state = playing();
  const settings = structuredClone(state.settings);
  assert.equal(werewolves.handle(state, host, { type: "abort" }, context), "save");
  assert.deepEqual(state, { ...werewolves.create(), settings });
  assert.equal(werewolves.takeResult?.(state), null);
});

test("a non-host GM, admin, player or spectator cannot exit Werewolves", () => {
  for (const actor of [
    { ...host, userId: "gm", isHost: false },
    { ...host, userId: "admin", isHost: false, isAdmin: true },
    { ...host, userId: "player", isHost: false },
    { ...host, userId: "spectator", isHost: false }
  ]) {
    const state = playing();
    const before = structuredClone(state);
    assert.deepEqual(werewolves.handle(state, actor, { type: "abort" }, context), { error: "Only the host can exit the game." });
    assert.deepEqual(state, before);
  }
});

test("returning to lobby preserves the previous village seating order and GM", () => {
  const state = playing();
  state.phase = "results";
  state.gmId = "gm";
  state.gmName = "GM";
  state.settings.rolePool = ["seer", "wolf"];
  state.seats = {
    third: { id: "third", username: "Third", role: "wise-wolf", alive: false, publiclyRevealed: true, order: 2 },
    first: { id: "first", username: "First", role: "seer", alive: true, order: 0 },
    second: { id: "second", username: "Second", role: "hunter", alive: false, order: 1 }
  };
  state.mayorId = "first";
  state.deaths = [{ userId: "second", reason: "lynching", order: 0, revealedRole: "hunter" }];
  state.steps = [{ id: "result", kind: "lynch-kill", phase: "day", day: 3, actorMode: "gm", prompt: "Result", targetId: "second" }];
  state.stepHistory = [{ step: state.steps[0], submissions: {}, override: null, chosen: { targetId: "second" }, names: {} }];
  const admin = { ...host, userId: "admin", isHost: true, isAdmin: true };

  assert.equal(werewolves.handle(state, admin, { type: "close_results" }, context), "save");
  assert.equal(state.phase, "lobby");
  assert.equal(state.gmId, "gm");
  assert.equal(state.gmName, "GM");
  assert.deepEqual(Object.values(state.seats).sort((a, b) => a.order - b.order).map(player => player.id), ["first", "second", "third"]);
  assert.deepEqual(Object.values(state.seats).map(player => player.role), [undefined, undefined, undefined]);
  assert.deepEqual(Object.values(state.seats).map(player => player.alive), [true, true, true]);
  assert.equal(state.mayorId, null);
  assert.equal(state.deaths.length, 0);
  assert.equal(state.steps.length, 0);
  assert.deepEqual(state.stepHistory, []);
});

test("exit is rejected outside an active Werewolves game", () => {
  for (const phase of ["lobby", "results"] as const) {
    const state = werewolves.create();
    state.phase = phase;
    const before = structuredClone(state);
    assert.deepEqual(werewolves.handle(state, host, { type: "abort" }, context), { error: "No game is in progress." });
    assert.deepEqual(state, before);
  }
});

test("the GM records individual wolf choices inline without overriding the whole pack", () => {
  const state = playing();
  state.seats = {
    wolf: { id: "wolf", username: "Wolf", order: 0, alive: true, role: "wise-wolf" },
    other: { id: "other", username: "Other", order: 1, alive: true, role: "sniffer" },
    villager: { id: "villager", username: "Villager", order: 2, alive: true, role: "seer" }
  };
  state.steps = [{ id: "wolves", phase: "night", day: 3, kind: "wolf-target", prompt: "Choose", actorMode: "wolves" }];
  const gm = { ...host, userId: "gm", isHost: false };
  state.overrides.wolves = { pass: true };
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { forUserId: "wolf", vote: { targetId: "villager" } } }, context), "save");
  assert.deepEqual(state.submissions.wolves.wolf, { userId: "wolf", targetId: "villager" });
  assert.equal(state.overrides.wolves, undefined);
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { forUserId: "other", vote: { pass: true } } }, context), "save");
  assert.deepEqual(state.submissions.wolves.other, { userId: "other", pass: true });
  assert.equal(state.submissions.wolves.wolf.targetId, "villager");
  const before = structuredClone(state);
  assert.equal(typeof werewolves.handle(state, gm, { type: "gm_action", value: { forUserId: "villager", vote: { pass: true } } }, context), "object");
  assert.deepEqual(state, before);
  assert.equal(werewolves.handle(state, host, { type: "gm_action", value: { forUserId: "wolf", vote: { pass: true } } }, context), "ignore");
});

test("confirmed steps retain immutable GM-only history without rewinding gameplay", () => {
  const state = playing();
  state.seats = {
    p1: { id: "p1", username: "Alice", order: 0, alive: true, role: "seer" },
    p2: { id: "p2", username: "Bob", order: 1, alive: true, role: "wise-wolf" }
  };
  state.steps = [
    { id: "nominate", kind: "mayor-nominations", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Who runs?" },
    { id: "speeches", kind: "mayor-speeches", actorMode: "gm", phase: "before-first-night", day: 1, prompt: "Speeches" }
  ];
  state.submissions.nominate = { p1: { candidate: true }, p2: { candidate: true } };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].id, "speeches");
  assert.deepEqual(state.mayorCandidates, ["p1", "p2"]);
  assert.equal(state.submissions.nominate, undefined);
  assert.equal(state.stepHistory?.length, 1);
  assert.equal(state.stepHistory![0].submissions.p1.candidate, true);
  state.seats.p1.username = "Renamed";
  assert.equal(state.stepHistory![0].names.p1, "Alice");
  const connected = new Set(["p1", "p2", "gm"]);
  assert.equal((werewolves.snapshot(state, "gm", connected).stepHistory as unknown[]).length, 1);
  assert.equal(werewolves.snapshot(state, "p1", connected).stepHistory, undefined);
  assert.equal(werewolves.snapshot(state, "spectator", connected).stepHistory, undefined);
  const restored = JSON.parse(JSON.stringify(state));
  assert.deepEqual(restored.stepHistory, state.stepHistory);
  const count = state.stepHistory!.length;
  assert.equal(werewolves.handle(state, host, { type: "confirm_step" }, context), "ignore");
  assert.equal(state.stepHistory!.length, count);
  assert.equal(werewolves.handle(state, host, { type: "abort" }, context), "save");
  assert.equal(state.stepHistory, undefined);
});

function snifferGame(firstNight: boolean, wolfTarget: boolean) {
  const state = playing();
  state.firstNight = firstNight;
  state.mayorId = "sniffer";
  state.seats = {
    sniffer: { id: "sniffer", username: "Sniffer", order: 0, alive: true, role: "sniffer" },
    target: { id: "target", username: "Target", order: 1, alive: true, role: wolfTarget ? "wise-wolf" : "seer" }
  };
  state.steps = [
    { id: "sniff", kind: "sniffer-check", actorMode: "role", actorId: "sniffer", role: "sniffer", phase: "night", day: 3, prompt: "Check a player", required: true },
    { id: "wolves", kind: "wolf-target", actorMode: "wolves", phase: "night", day: 3, prompt: "Choose a target", required: true }
  ];
  state.submissions.sniff = { sniffer: { targetId: "target" } };
  return state;
}

test("Sniffer result is private and acknowledgement never auto-advances", () => {
  const state = snifferGame(true, false);
  const gm = { ...host, userId: "gm", isHost: false };
  const sniffer = { ...host, userId: "sniffer", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  const resultStep = state.steps[0];
  assert.equal(resultStep.kind, "sniffer-result");
  assert.deepEqual(resultStep.data, { result: "role", role: "seer", targetId: "target" });
  const connected = new Set(["gm", "sniffer", "target"]);
  const own = werewolves.snapshot(state, "sniffer", connected);
  assert.equal(own.canAct, true);
  assert.deepEqual((own.privatePrompt as { data: unknown }).data, resultStep.data);
  for (const id of ["target", "spectator"]) {
    const snapshot = werewolves.snapshot(state, id, connected);
    assert.equal(snapshot.privatePrompt, null);
    assert.equal(snapshot.currentStep, null);
    assert.equal(snapshot.canAct, false);
    assert.deepEqual(snapshot.privateResults, {});
    assert.equal(snapshot.gmPrivateResults, undefined);
  }
  const before = structuredClone(state);
  assert.equal(werewolves.handle(state, { ...sniffer, userId: "target" }, { type: "select_action", value: { acknowledged: true } }, context), "ignore");
  assert.deepEqual(state, before);
  assert.equal(werewolves.handle(state, sniffer, { type: "select_action", value: { acknowledged: false } }, context), "save");
  assert.equal(werewolves.handle(state, sniffer, { type: "select_action", value: { acknowledged: true } }, context), "save");
  assert.equal(state.steps[0].id, resultStep.id);
  const gmStep = werewolves.snapshot(state, "gm", connected).currentStep as { submissions: Record<string, { acknowledged: boolean }> };
  assert.equal(gmStep.submissions.sniffer.acknowledged, true);
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].id, "wolves");
});

test("Sniffer acknowledgement is required and later-night checks reveal the target's role", () => {
  const state = snifferGame(false, false);
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "sniffer-result");
  assert.equal(state.steps[0].data?.role, "seer");
  assert.equal(state.steps[0].required, true);
  const before = structuredClone(state);
  assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Wait for the Sniffer to confirm seeing the result." });
  assert.deepEqual(state, before);
  assert.equal(werewolves.handle(state, { ...host, userId: "sniffer", isHost: false }, { type: "select_action", value: { acknowledged: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].id, "wolves");
});

test("the Sniffer cannot check Werewolves, including themself", () => {
  for (const firstNight of [true, false]) {
    const state = snifferGame(firstNight, true);
    delete state.submissions.sniff;
    state.seats.villager = { id: "villager", username: "Villager", order: 2, alive: true, role: "seer" };
    const gm = { ...host, userId: "gm", isHost: false };
    const sniffer = { ...host, userId: "sniffer", isHost: false };

    for (const viewer of ["sniffer", "gm"]) {
      const view = werewolves.snapshot(state, viewer, new Set());
      const data = viewer === "gm"
        ? (view.currentStep as { data: { eligibleTargetIds: string[] } }).data
        : (view.privatePrompt as { data: { eligibleTargetIds: string[] } }).data;
      assert.deepEqual(data.eligibleTargetIds, ["villager"]);
    }
    for (const targetId of ["target", "sniffer"]) {
      assert.match(String((werewolves.handle(state, sniffer, { type: "select_action", value: { targetId } }, context) as { error: string }).error), /cannot check a Werewolf|another player/);
      assert.match(String((werewolves.handle(state, gm, { type: "gm_action", value: { targetId } }, context) as { error: string }).error), /cannot check a Werewolf|another player/);
    }
    assert.equal(werewolves.handle(state, sniffer, { type: "select_action", value: { targetId: "villager" } }, context), "save");
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps[0].kind, "sniffer-result");
    assert.deepEqual(state.steps[0].data, { result: "role", role: "seer", targetId: "villager" });
    assert.equal(state.steps.some(step => step.kind === "sniffer-check"), false);
  }
});

test("the Seer cannot check themself", () => {
  const state = playing();
  state.mayorId = "seer";
  state.seats = {
    seer: { id: "seer", username: "Sam", role: "seer", alive: true, order: 0 },
    p1: { id: "p1", username: "Alice", role: "hunter", alive: true, order: 1 }
  };
  state.steps = [{ id: "look", kind: "seer-check", phase: "night", day: 3, actorMode: "role", role: "seer", actorId: "seer", required: true, prompt: "Look" }];
  const gm = { ...host, userId: "gm", isHost: false };
  const seer = { ...host, userId: "seer", username: "Sam", isHost: false };
  assert.match(String((werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "seer" } }, context) as { error: string }).error), /another player/);
  assert.equal(werewolves.handle(state, seer, { type: "select_action", value: { targetId: "seer" } }, context), "save");
  assert.match(String((werewolves.handle(state, gm, { type: "confirm_step" }, context) as { error: string }).error), /another player/);
  assert.equal(werewolves.handle(state, seer, { type: "select_action", value: { targetId: "p1" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
});

test("only participating wolves see the pack's roles during target selection", () => {
  const state = snifferGame(false, true);
  state.steps.shift();
  state.seats.villager = { id: "villager", username: "Villager", order: 2, alive: true, role: "seer" };
  state.seats.child = { id: "child", username: "Child", order: 3, alive: true, role: "wolfchild" };
  state.seats.dead = { id: "dead", username: "Dead wolf", order: 4, alive: false, role: "throatcutter" };
  state.seats.away = { id: "away", username: "Absent wolf", order: 5, alive: true, role: "cloaked-wolf" };
  state.absentId = "away";
  state.absentThroughNight = state.day;
  const connected = new Set(Object.keys(state.seats));
  const seatsFor = (id: string) => werewolves.snapshot(state, id, connected).seats as {
    id: string; role?: string; packRevealed?: boolean; publiclyRevealed: boolean;
  }[];
  for (const id of ["sniffer", "target"]) {
    const seats = seatsFor(id);
    assert.deepEqual(seats.filter(player => player.packRevealed).map(player => player.id), ["sniffer", "target"]);
    assert.equal(seats.find(player => player.id === "target")?.role, "wise-wolf");
    for (const hidden of ["villager", "child", "dead", "away"]) {
      assert.equal(seats.find(player => player.id === hidden)?.role, undefined);
    }
    assert.equal(seats.some(player => player.publiclyRevealed), false);
  }
  for (const id of ["villager", "child", "dead", "away", "spectator"]) {
    assert.equal(seatsFor(id).some(player => player.packRevealed), false);
    assert.equal(seatsFor(id).find(player => player.id === "sniffer")?.role, undefined);
  }
  state.wolfchildTarget = "dead";
  assert.equal(seatsFor("sniffer").find(player => player.id === "child")?.role, "wolfchild");
  assert.equal(seatsFor("child").find(player => player.id === "sniffer")?.packRevealed, true);
  state.steps[0].kind = "night-deaths";
  assert.equal(seatsFor("sniffer").some(player => player.packRevealed), false);
  assert.equal(seatsFor("sniffer").find(player => player.id === "target")?.role, undefined);
});

test("visible role badges receive current factions without exposing hidden factions", () => {
  const state = snifferGame(false, false);
  state.seats.child = { id: "child", username: "Child", order: 2, alive: true, role: "wolfchild", publiclyRevealed: true };
  state.seats.fool = { id: "fool", username: "Fool", order: 3, alive: true, role: "fool", publiclyRevealed: true };
  state.wolfchildTarget = "target";
  const seatsFor = (id: string) => werewolves.snapshot(state, id, new Set()).seats as { id: string; faction?: string }[];
  assert.equal(seatsFor("spectator").find(player => player.id === "child")?.faction, "villager");
  assert.equal(seatsFor("spectator").find(player => player.id === "fool")?.faction, "neutral");
  assert.equal(seatsFor("spectator").find(player => player.id === "sniffer")?.faction, undefined);
  assert.equal(seatsFor("gm").find(player => player.id === "sniffer")?.faction, "werewolf");
  assert.equal(seatsFor("gm").find(player => player.id === "target")?.faction, "villager");
  state.seats.target.alive = false;
  assert.equal(seatsFor("spectator").find(player => player.id === "child")?.faction, "werewolf");
  assert.equal(seatsFor("child").find(player => player.id === "child")?.faction, "werewolf");
});

test("pack attacks reject wolves and converted Wolfchildren on every recording path", () => {
  const state = snifferGame(false, true);
  state.steps.shift();
  state.seats.child = { id: "child", username: "Child", order: 2, alive: true, role: "wolfchild" };
  state.seats.villager = { id: "villager", username: "Villager", order: 3, alive: true, role: "seer" };
  state.wolfchildTarget = "villager";
  const gm = { ...host, userId: "gm", isHost: false };
  const wolf = { ...host, userId: "sniffer", isHost: false };
  for (const targetId of ["sniffer", "target"]) {
    for (const [actor, message] of [
      [wolf, { type: "select_action", value: { targetId } }],
      [gm, { type: "gm_action", value: { targetId } }],
      [gm, { type: "gm_action", value: { forUserId: "sniffer", vote: { targetId } } }]
    ] as const) {
      const before = structuredClone(state);
      assert.deepEqual(werewolves.handle(state, actor, message, context), { error: "Werewolves cannot attack another Werewolf." });
      assert.deepEqual(state, before);
    }
  }
  assert.equal(werewolves.snapshot(state, "child", new Set()).canAct, false);
  assert.equal(werewolves.handle(state, wolf, { type: "select_action", value: { targetId: "child" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "child" } }, context), "save");
  state.seats.villager.alive = false;
  assert.equal(werewolves.snapshot(state, "child", new Set()).canAct, true);
  const before = structuredClone(state);
  assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Werewolves cannot attack another Werewolf." });
  assert.deepEqual(state, before);
  assert.deepEqual(werewolves.handle(state, wolf, { type: "select_action", value: { targetId: "child" } }, context),
    { error: "Werewolves cannot attack another Werewolf." });
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { pass: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.night.wolfTarget, null);
});

test("night deaths begin daytime at dawn before death reveals and the win check", () => {
  const state = snifferGame(false, false);
  state.settings.moonCards = false;
  state.steps = [{ id: "town", kind: "town-name", phase: "before-first-night", day: 3, actorMode: "mayor", prompt: "Name the town", required: true }];
  state.overrides.town = { name: "Dawn town" };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "go-to-sleep");
  assert.equal(state.steps[0].prompt, "Tell everyone to close their eyes and go to sleep.");
  assert.equal(state.steps[0].actorMode, "gm");
  assert.equal(werewolves.snapshot(state, "target", new Set()).canAct, false);
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps.find(step => step.kind !== "pretend-role")?.kind, "seer-check");
  const wake = state.steps.find(item => item.kind === "dawn")!;
  const dawn = state.steps.find(item => item.kind === "night-deaths")!;
  assert.equal(wake.phase, "day");
  assert.equal(dawn.phase, "day");
  assert.deepEqual(state.steps.slice(-2).map(item => item.id), [wake.id, dawn.id]);
  assert.equal(state.steps.filter(item => item.phase === "night").some(item => item.kind === "night-deaths" || item.kind === "dawn"), false);
  state.steps = [wake, dawn];
  state.night.wolfTarget = "target";
  const snapshot = werewolves.snapshot(state, "target", new Set());
  assert.equal((snapshot.publicStep as { phase: string }).phase, "day");
  assert.equal((snapshot.publicStep as { kind: string }).kind, "dawn");
  const beforePreview = structuredClone(state);
  const upcoming = werewolves.snapshot(state, "gm", new Set()).upcomingSteps as { phase: string; current?: boolean; steps: string[] }[];
  assert.equal(upcoming[0].phase, "day");
  assert.equal(upcoming[0].current, true);
  assert.ok(upcoming[0].steps.includes("Discussion"));
  assert.deepEqual(upcoming[0].steps.slice(0, 3), ["Wake everyone up at dawn", "Pretend: Bearman's report", "Reveal night deaths"]);
  assert.ok(upcoming[0].steps.includes("Check faction win conditions"));
  assert.equal(upcoming[1].phase, "night");
  assert.deepEqual(state, beforePreview);
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "pretend-role");
  assert.equal(state.steps[0].role, "bearman");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "night-deaths");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "death-reveal");
  assert.equal(state.steps[0].phase, "day");
  assert.equal(state.steps[1].kind, "day-check");
  assert.equal(state.nightActive, false);
  const after = werewolves.snapshot(state, "gm", new Set()).upcomingSteps as { current?: boolean }[];
  assert.equal(after.some(group => group.current), false);
});

test("existing queued night-death steps migrate to daytime", () => {
  const state = snifferGame(false, false);
  state.steps = [{ id: "dawn", kind: "night-deaths", phase: "night", day: 3, actorMode: "gm", prompt: "Resolve deaths" }];
  werewolves.migrate?.(state);
  assert.equal(state.steps[0].phase, "day");
});

test("GM and player individual choices synchronize privately in both directions", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "wolfchild";
  state.steps = [{ id: "imitate", kind: "wolfchild-target", phase: "night", day: 3, actorMode: "role", actorId: "sniffer", role: "wolfchild", required: true, prompt: "Choose an imitation target" }];
  const gm = { ...host, userId: "gm", isHost: false };
  const player = { ...host, userId: "sniffer", isHost: false };
  const connected = new Set(["gm", "sniffer", "target"]);
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "target" } }, context), "save");
  assert.deepEqual(werewolves.snapshot(state, "sniffer", connected).action, { targetId: "target" });
  for (const id of ["target", "spectator"]) assert.equal(werewolves.snapshot(state, id, connected).action, null);
  assert.equal(werewolves.handle(state, player, { type: "select_action", value: { targetId: "sniffer" } }, context), "save");
  assert.equal(state.overrides.imitate, undefined);
  const current = werewolves.snapshot(state, "gm", connected).currentStep as { submissions: Record<string, { targetId: string }> };
  assert.equal(current.submissions.sniffer.targetId, "sniffer");
  assert.deepEqual(werewolves.snapshot(state, "sniffer", connected).action, { targetId: "sniffer", userId: "sniffer" });
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "target" } }, context), "save");
  assert.deepEqual(werewolves.snapshot(state, "sniffer", connected).action, { targetId: "target" });
});

test("Seer result stays private and blocks advancement until the Seer acknowledges", () => {
  for (const hidden of [false, true]) {
    const state = snifferGame(false, false);
    state.seats.sniffer.role = "seer";
    state.seats.target.role = hidden ? "cloaked-wolf" : "hunter";
    state.steps[0] = { ...state.steps[0], kind: "seer-check", role: "seer" };
    const gm = { ...host, userId: "gm", isHost: false };
    const seer = { ...host, userId: "sniffer", isHost: false };
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    const result = state.steps[0];
    assert.equal(result.kind, "seer-result");
    assert.equal(result.required, true);
    assert.deepEqual(result.data, hidden
      ? { result: "thumbs-down", targetId: "target" }
      : { result: "role", role: "hunter", targetId: "target" });
    const connected = new Set(["gm", "sniffer", "target"]);
    assert.deepEqual((werewolves.snapshot(state, "sniffer", connected).privatePrompt as { data: unknown }).data, result.data);
    for (const id of ["target", "spectator"]) {
      const snapshot = werewolves.snapshot(state, id, connected);
      assert.equal(snapshot.privatePrompt, null);
      assert.deepEqual(snapshot.privateResults, {});
      assert.equal(snapshot.currentStep, null);
    }
    const before = structuredClone(state);
    assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Wait for the Seer to confirm seeing the result." });
    assert.deepEqual(state, before);
    assert.equal(werewolves.handle(state, { ...seer, userId: "target" }, { type: "select_action", value: { acknowledged: true } }, context), "ignore");
    assert.equal(werewolves.handle(state, seer, { type: "select_action", value: { acknowledged: false } }, context), "save");
    state.overrides[result.id] = { acknowledged: false };
    assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Wait for the Seer to confirm seeing the result." });
    assert.equal(werewolves.handle(state, seer, { type: "select_action", value: { acknowledged: true } }, context), "save");
    assert.equal(state.steps[0].id, result.id);
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps[0].id, "wolves");
  }
});

test("GM and player can both toggle private result acknowledgement", () => {
  for (const kind of ["seer-result", "sniffer-result"]) {
    const state = snifferGame(false, false);
    state.seats.sniffer.role = kind === "seer-result" ? "seer" : "sniffer";
    state.steps[0] = { ...state.steps[0], kind, role: state.seats.sniffer.role };
    const gm = { ...host, userId: "gm", isHost: false };
    const player = { ...host, userId: "sniffer", isHost: false };
    const connected = new Set(["gm", "sniffer"]);
    assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { acknowledged: true } }, context), "save");
    assert.deepEqual(werewolves.snapshot(state, "sniffer", connected).action, { acknowledged: true });
    assert.equal(werewolves.handle(state, player, { type: "select_action", value: { acknowledged: false } }, context), "save");
    assert.equal(state.overrides.sniff, undefined);
    assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: `Wait for the ${kind === "seer-result" ? "Seer" : "Sniffer"} to confirm seeing the result.` });
    assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { acknowledged: true } }, context), "save");
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps[0].id, "wolves");
  }
});

test("Little Girl privately learns where a player went and who visited them, and acknowledges the result", () => {
  for (const visited of [true, false]) {
    const state = snifferGame(false, false);
    state.seats.sniffer.role = "little-girl";
    state.seats.other = { id: "other", username: "Other", order: 2, alive: true, role: "hunter" };
    state.steps[0] = { ...state.steps[0], kind: "little-girl-check", role: "little-girl" };
    state.nightVisits = visited ? [{ from: "target", to: "other" }, { from: "other", to: "target" }] : [];
    const gm = { ...host, userId: "gm", isHost: false };
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    const result = state.steps[0];
    assert.equal(result.kind, "little-girl-result");
    assert.deepEqual(result.data, { targetId: "target", wentToIds: visited ? ["other"] : [], visitedByIds: visited ? ["other"] : [] });
    const own = werewolves.snapshot(state, "sniffer", new Set());
    assert.deepEqual((own.privatePrompt as { data: unknown }).data, result.data);
    assert.equal(werewolves.snapshot(state, "target", new Set()).privatePrompt, null);
    assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Wait for the Little Girl to confirm seeing the result." });
    assert.equal(werewolves.handle(state, { ...host, userId: "sniffer", isHost: false }, { type: "select_action", value: { acknowledged: true } }, context), "save");
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps[0].id, "wolves");
  }
});

test("Guard has a private result step with shared acknowledgement buttons", () => {
  const state = snifferGame(false, true);
  state.seats.sniffer.role = "guard";
  state.steps[0] = { ...state.steps[0], kind: "guard-check", role: "guard" };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps[0].kind, "guard-result");
  assert.deepEqual(state.steps[0].data, { targetId: "target", result: "thumbs-up" });
  assert.equal(werewolves.snapshot(state, "target", new Set()).privatePrompt, null);
  assert.deepEqual(werewolves.handle(state, gm, { type: "confirm_step" }, context), { error: "Wait for the Guard to confirm seeing the result." });
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { acknowledged: true } }, context), "save");
  assert.deepEqual(werewolves.snapshot(state, "sniffer", new Set()).action, { acknowledged: true });
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
});

test("night-death preview lists only actual deaths, with protection and potion notes below", () => {
  for (const scenario of ["miss", "saved", "protected", "knight-saved", "elder", "poison"] as const) {
    const state = playing();
    state.settings.moonCards = false;
    state.seats = {
      wolf: { id: "wolf", username: "Wolf", order: 0, alive: true, role: "wise-wolf" },
      victim: { id: "victim", username: "Victim", order: 1, alive: true, role: scenario === "elder" ? "elder" : "seer" },
      knight: { id: "knight", username: "Knight", order: 2, alive: true, role: "old-knight" },
      other: { id: "other", username: "Other", order: 3, alive: true, role: "guard" }
    };
    state.mayorId = "other";
    state.steps = [{ id: "dawn", kind: "night-deaths", phase: "day", day: 3, prompt: "Resolve", actorMode: "gm" }];
    state.night.wolfTarget = "victim";
    state.night.oldKnightTarget = scenario === "protected" || scenario === "knight-saved" ? "victim" : "other";
    state.night.alchemistSaveTarget = scenario === "saved" ? "victim" : scenario === "knight-saved" ? "knight" : null;
    state.night.poisonTarget = scenario === "poison" ? "other" : null;
    const before = structuredClone(state);
    const preview = werewolves.snapshot(state, "gm", new Set()).nightDeathPreview as {
      deaths: { id: string; reason: string }[]; notes: string[];
    };
    assert.deepEqual(state, before);
    const expected = scenario === "saved" || scenario === "elder" ? []
      : scenario === "protected" ? ["knight", "wolf"]
      : scenario === "knight-saved" ? ["wolf"]
      : scenario === "poison" ? ["victim", "other"] : ["victim"];
    assert.deepEqual(preview.deaths.map(death => death.id).sort(), expected.sort());
    if (scenario === "protected") {
      assert.equal(preview.deaths.find(death => death.id === "knight")?.reason, "Old Knight's Last Stand");
    }
    if (scenario === "protected" || scenario === "knight-saved") {
      assert.equal(preview.deaths.find(death => death.id === "wolf")?.reason, "Old Knight's Revenge");
    }
    assert.equal(preview.notes.some(note => note.includes("did not stop")), !["protected", "knight-saved"].includes(scenario));
    assert.equal(preview.notes.some(note => note.includes("saved by")), ["saved", "knight-saved"].includes(scenario));
    const elderNote = "The Werewolves targeted Victim, the Elder, who was not devoured because the Elder cannot be killed by their attack.";
    assert.equal(preview.notes.includes(elderNote), scenario === "elder");
    assert.equal(werewolves.snapshot(state, "wolf", new Set()).nightDeathPreview, undefined);
    assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
    if (scenario === "elder") {
      assert.ok((state.actions.nightResolutionSummary?.events as string[]).includes(elderNote));
    }
    assert.deepEqual(state.steps.filter(step => step.kind === "death-reveal").map(step => step.targetId).sort(), expected.sort());
    for (const death of preview.deaths) {
      assert.equal(state.steps.find(step => step.kind === "death-reveal" && step.targetId === death.id)?.data?.reason, death.reason);
    }
  }
});

test("Bearman report previews living seating neighbours, excluding the Cloaked Wolf", () => {
  const state = playing();
  state.settings.rolePool.push("bearman");
  state.mayorId = "bear";
  state.seats = {
    bear: { id: "bear", username: "Bear", role: "bearman", alive: true, order: 0 },
    dead: { id: "dead", username: "Dead", role: "wise-wolf", alive: false, order: 1 },
    right: { id: "right", username: "Right", role: "cloaked-wolf", alive: true, order: 2 },
    left: { id: "left", username: "Left", role: "wolfchild", alive: true, order: 3 }
  };
  state.steps = [{ id: "bear", kind: "bearman-growl", phase: "day", day: 3, actorMode: "gm", prompt: "Report" }];
  const report = () => (werewolves.snapshot(state, "gm", new Set()).gmActions as { bearman: { growl: boolean; reasons: string[]; neighbors: string[] } }).bearman;
  assert.equal(report().growl, false);
  assert.deepEqual(report().neighbors, ["left", "right"]);
  assert.ok(report().reasons.some(reason => reason.includes("Cloaked Wolf counts as a Villager")));
  state.wolfchildTarget = "dead";
  assert.equal(report().growl, true);
  assert.ok(report().reasons.some(reason => reason.includes("Left") && reason.includes("Werewolf-aligned")));
  assert.equal(werewolves.snapshot(state, "right", new Set()).gmActions, undefined);
  assert.equal(werewolves.snapshot(state, "right", new Set()).publicActions.bearGrowl, null);
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.deepEqual(werewolves.snapshot(state, "right", new Set()).publicActions.bearGrowl, { growl: true });
});

test("Bearman report is removed after death or when not in the pool", () => {
  for (const inPool of [true, false]) {
    const state = playing();
    state.settings.rolePool = inPool ? ["bearman", "seer"] : ["seer"];
    state.seats = {
      bear: { id: "bear", username: "Bear", role: "bearman", alive: true, order: 0 },
      mayor: { id: "mayor", username: "Mayor", role: "seer", alive: true, order: 1 }
    };
    state.mayorId = "mayor";
    state.steps = [
      { id: "death", kind: "death-reveal", phase: "day", day: 3, actorMode: "gm", prompt: "Death", targetId: "bear", data: { reason: "Werewolves" } },
      { id: "bear", kind: "bearman-growl", phase: "day", day: 3, actorMode: "gm", prompt: "Report" },
      { id: "discussion", kind: "discussion", phase: "day", day: 3, actorMode: "gm", prompt: "Discuss" }
    ];
    if (inPool) {
      assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
      assert.equal(state.seats.bear.alive, false);
    } else {
      werewolves.migrate?.(state);
    }
    assert.equal(state.steps.some(step => step.kind === "bearman-growl"), false);
  }
});

test("Bearman growl follows dawn, comes before night deaths, and is skipped when the Bearman dies at night", () => {
  for (const bearmanDies of [false, true]) {
    const state = snifferGame(false, false);
    state.settings.rolePool = ["bearman", "seer", "wise-wolf"];
    state.settings.wolfCount = 1;
    state.seats.bear = { id: "bear", username: "Bearman", role: "bearman", alive: true, order: 0 };
    state.seats.target.role = bearmanDies ? "bearman" : "seer";
    if (bearmanDies) {
      delete state.seats.bear;
    }
    state.night.wolfTarget = bearmanDies ? "target" : "sniffer";
    state.steps = [
      { id: "wake", kind: "dawn", phase: "day", day: 3, actorMode: "gm", prompt: "Wake up" },
      { id: "dawn", kind: "night-deaths", phase: "day", day: 3, actorMode: "gm", prompt: "Dawn" }
    ];

    const gm = { ...host, userId: "gm", isHost: false };
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");

    if (bearmanDies) {
      assert.equal(state.steps[0].kind, "night-deaths");
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
      assert.equal(state.steps[0].kind, "death-reveal");
      assert.equal(state.steps.some(step => step.kind === "bearman-growl"), false);
      assert.equal(state.steps.some(step => step.kind === "pretend-role" && step.role === "bearman"), false);
    } else {
      assert.equal(state.steps[0].kind, "bearman-growl");
      assert.equal(state.steps[1].kind, "night-deaths");
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
      assert.equal(state.steps[0].kind, "death-reveal");
      assert.equal(state.steps[1].kind, "day-check");
    }
  }
});

test("revealed death causes are public while Buried still hides roles", () => {
  for (const buried of [true, false]) {
    const state = snifferGame(false, false);
    state.buried = buried;
    state.steps = [{ id: "death", kind: "death-reveal", phase: "day", day: 3, actorMode: "gm", prompt: "Reveal", targetId: "target", data: { reason: "Alchemist's poison" } }];
    assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
    for (const id of ["gm", "sniffer", "spectator"]) {
      const snapshot = werewolves.snapshot(state, id, new Set());
      const deaths = snapshot.deaths as { reason: string; role?: string }[];
      assert.equal(deaths[0].reason, "Alchemist's poison");
      assert.equal(deaths[0].role, buried ? undefined : "seer");
      assert.ok((snapshot.events as string[]).some(event => event.includes("dies (Alchemist's poison)")));
    }
  }
});

test("heartbreak death causes name the lover in public events and existing death records", () => {
  const state = snifferGame(false, false);
  state.lovers = ["sniffer", "target"];
  state.seats.sniffer.alive = false;
  state.mayorId = "target";
  state.steps = [{ id: "heartbreak", kind: "death-reveal", phase: "day", day: 3, actorMode: "gm", prompt: "Reveal", targetId: "target", data: { reason: "heartbreak" } }];
  assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
  assert.equal(state.deaths[0].reason, "heartbreak");
  for (const id of ["gm", "target", "spectator"]) {
    const snapshot = werewolves.snapshot(state, id, new Set());
    assert.equal((snapshot.deaths as { reason: string }[])[0].reason, "heartbreak — in love with Sniffer");
    assert.ok((snapshot.events as string[]).some(event => event.includes("heartbreak — in love with Sniffer")));
  }
});

test("a determined lynch result cannot be changed by the GM or a stale override", () => {
  const state = snifferGame(false, false);
  state.steps = [{ id: "lynch", kind: "lynch-result", phase: "day", day: 3, actorMode: "gm", prompt: "Last player", targetId: "target", required: true }];
  const gm = { ...host, userId: "gm", isHost: false };
  assert.deepEqual(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "sniffer" } }, context),
    { error: "The lynch target is already determined and cannot be changed." });
  state.overrides.lynch = { targetId: "sniffer" };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.lynchTarget, "target");
  assert.equal(state.steps[0].kind, "pretend-role");
  assert.equal(state.steps[0].role, "judge");
  assert.equal(state.steps[1].targetId, "target");
});

test("the Wise Wolf warns the Werewolves when they target the Wolfchild", () => {
  for (const [targetRole, warned] of [["wolfchild", true], ["seer", false]] as const) {
    const state = playing();
    state.seats = {
      wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 0 },
      target: { id: "target", username: "Target", role: targetRole, alive: true, order: 1 },
      other: { id: "other", username: "Other", role: "seer", alive: true, order: 2 }
    };
    state.steps = [{ id: "wolves", phase: "night", day: 3, kind: "wolf-target", prompt: "Choose", actorMode: "wolves" }];
    state.submissions = { wolves: { wolf: { targetId: "target" } } };
    assert.equal(werewolves.snapshot(state, "wolf", new Set()).wolfWarning, warned);
    const gmStep = werewolves.snapshot(state, "gm", new Set()).currentStep as { wiseWolfWarning?: boolean };
    assert.equal(gmStep.wiseWolfWarning, warned);
  }
});

test("mayor election voters default to abstaining and abstentions are not counted", () => {
  const state = playing();
  state.mayorId = null;
  state.seats = {
    p1: { id: "p1", username: "Alice", role: "seer", alive: true, order: 0 },
    p2: { id: "p2", username: "Bob", role: "wise-wolf", alive: true, order: 1 },
    p3: { id: "p3", username: "Cara", role: "hunter", alive: true, order: 2 }
  };
  state.mayorCandidates = ["p1", "p2"];
  state.steps = [{ id: "elect", kind: "mayor-election", actorMode: "living", phase: "before-first-night", day: 1, prompt: "Vote", required: true }];
  const gm = { ...host, userId: "gm", isHost: false };

  const view = werewolves.snapshot(state, "p3", new Set());
  assert.deepEqual(view.action, { abstain: true, userId: "p3" });

  assert.match(String((werewolves.handle(state, gm, { type: "confirm_step" }, context) as { error: string }).error), /no unique mayor/);

  const alice = { ...host, userId: "p1", username: "Alice", isHost: false };
  assert.equal(werewolves.handle(state, alice, { type: "select_action", value: { targetId: "p2" } }, context), "save");
  const bob = { ...host, userId: "p2", username: "Bob", isHost: false };
  assert.equal(werewolves.handle(state, bob, { type: "select_action", value: { abstain: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.mayorId, "p2");
});

test("both lovers confirm the lovers-meet step before the GM can continue", () => {
  const state = playing();
  state.seats = {
    a: { id: "a", username: "Ann", role: "seer", alive: true, order: 0 },
    b: { id: "b", username: "Ben", role: "hunter", alive: true, order: 1 },
    c: { id: "c", username: "Cas", role: "wise-wolf", alive: true, order: 2 }
  };
  state.lovers = ["a", "b"];
  state.steps = [
    { id: "meet", kind: "lovers-meet", actorMode: "gm", phase: "night", day: 1, prompt: "Wake the lovers" },
    { id: "next", kind: "discussion", actorMode: "gm", phase: "day", day: 1, prompt: "Discuss" }
  ];
  const gm = { ...host, userId: "gm", isHost: false };
  const player = (userId: string) => ({ ...host, userId, username: userId, isHost: false });

  assert.equal(werewolves.snapshot(state, "a", new Set()).canAct, true);
  assert.equal(werewolves.snapshot(state, "c", new Set()).canAct, false);
  assert.equal(werewolves.handle(state, player("c"), { type: "select_action", value: { acknowledged: true } }, context), "ignore");
  assert.ok("error" in (werewolves.handle(state, player("a"), { type: "select_action", value: { targetId: "b" } }, context) as object));

  assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { acknowledged: true } }, context), "save");
  assert.match(String((werewolves.handle(state, gm, { type: "confirm_step" }, context) as { error: string }).error), /both lovers/);

  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { forUserId: "b", vote: { acknowledged: true } } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.steps.some(step => step.id === "meet"), false);
});

test("step history does not nest earlier history, so the stored state stays small", () => {
  const state = playing();
  state.mayorId = "p1";
  state.seats = {
    p1: { id: "p1", username: "Alice", role: "seer", alive: true, order: 0 },
    p2: { id: "p2", username: "Bob", role: "wise-wolf", alive: true, order: 1 }
  };
  state.steps = Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, kind: "discussion", actorMode: "gm" as const, phase: "day" as const, day: 3, prompt: `Talk ${i}` }));
  const gm = { ...host, userId: "gm", isHost: false };
  for (let i = 0; i < 12; i++) assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.equal(state.stepHistory?.length, 12);
  assert.ok(state.stepHistory!.every(entry => entry.before && entry.before.stepHistory === undefined));
  assert.ok(JSON.stringify(state).length < 200_000);
  const gmHistory = werewolves.snapshot(state, "gm", new Set()).stepHistory as Record<string, unknown>[];
  assert.ok(gmHistory.every(entry => !("before" in entry)));

  const nested = structuredClone(state);
  nested.stepHistory![5].before!.stepHistory = structuredClone(nested.stepHistory!.slice(0, 5));
  werewolves.migrate?.(nested);
  assert.equal(nested.stepHistory![5].before!.stepHistory, undefined);
});

test("the Guard cannot check themself", () => {
  const state = playing();
  state.mayorId = "p1";
  state.seats = {
    guard: { id: "guard", username: "Gus", role: "guard", alive: true, order: 0 },
    p1: { id: "p1", username: "Alice", role: "seer", alive: true, order: 1 },
    p2: { id: "p2", username: "Bob", role: "wise-wolf", alive: true, order: 2 }
  };
  state.steps = [{ id: "check", kind: "guard-check", phase: "night", day: 3, actorMode: "role", role: "guard", actorId: "guard", required: true, prompt: "Check" }];
  const gm = { ...host, userId: "gm", isHost: false };
  assert.match(String((werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "guard" } }, context) as { error: string }).error), /another player/);
  const guard = { ...host, userId: "guard", username: "Gus", isHost: false };
  assert.equal(werewolves.handle(state, guard, { type: "select_action", value: { targetId: "guard" } }, context), "save");
  assert.match(String((werewolves.handle(state, gm, { type: "confirm_step" }, context) as { error: string }).error), /another player/);
  assert.equal(werewolves.handle(state, guard, { type: "select_action", value: { targetId: "p1" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
});

test("night actions do not add village events", () => {
  const state = playing();
  state.mayorId = "cupido";
  state.seats = {
    cupido: { id: "cupido", username: "Cupido", role: "cupido", alive: true, order: 0 },
    child: { id: "child", username: "Child", role: "wolfchild", alive: true, order: 1 },
    wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 2 },
    p1: { id: "p1", username: "Alice", role: "seer", alive: true, order: 3 }
  };
  state.steps = [
    { id: "love", kind: "lovers", phase: "night", day: 3, actorMode: "role", role: "cupido", actorId: "cupido", required: true, prompt: "Choose lovers" },
    { id: "imitate", kind: "wolfchild-target", phase: "night", day: 3, actorMode: "role", role: "wolfchild", actorId: "child", required: true, prompt: "Imitate" },
    { id: "wolves", kind: "wolf-target", phase: "night", day: 3, actorMode: "wolves", required: true, prompt: "Attack" }
  ];
  const events = [...state.events];
  const gm = { ...host, userId: "gm", isHost: false };
  const confirmUntil = (kind: string) => {
    for (let i = 0; i < 10 && state.steps[0]?.kind !== kind; i++) {
      const step = state.steps[0];
      if (step.kind === "lovers-meet") for (const id of state.lovers ?? []) werewolves.handle(state, gm, { type: "gm_action", value: { forUserId: id, vote: { acknowledged: true } } }, context);
      if (step.kind === "feeling-watched") werewolves.handle(state, gm, { type: "gm_action", value: { acknowledged: true } }, context);
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    }
  };
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { targetIds: ["cupido", "p1"] } }, context), "save");
  confirmUntil("wolfchild-target");
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "p1" } }, context), "save");
  confirmUntil("wolf-target");
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { pass: true } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.deepEqual(state.events, events);
});

test("the Little Girl cannot check herself", () => {
  const state = playing();
  state.mayorId = "girl";
  state.seats = {
    girl: { id: "girl", username: "Lily", role: "little-girl", alive: true, order: 0 },
    p1: { id: "p1", username: "Alice", role: "seer", alive: true, order: 1 }
  };
  state.steps = [{ id: "peek", kind: "little-girl-check", phase: "night", day: 3, actorMode: "role", role: "little-girl", actorId: "girl", required: true, prompt: "Peek" }];
  const gm = { ...host, userId: "gm", isHost: false };
  const girl = { ...host, userId: "girl", username: "Lily", isHost: false };
  assert.match(String((werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "girl" } }, context) as { error: string }).error), /another player/);
  assert.equal(werewolves.handle(state, girl, { type: "select_action", value: { targetId: "girl" } }, context), "save");
  assert.match(String((werewolves.handle(state, gm, { type: "confirm_step" }, context) as { error: string }).error), /another player/);
  assert.equal(werewolves.handle(state, girl, { type: "select_action", value: { targetId: "p1" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
});

test("night actions are recorded as visits for the Little Girl", () => {
  const state = playing();
  state.mayorId = "seer";
  state.seats = {
    seer: { id: "seer", username: "Sam", role: "seer", alive: true, order: 0 },
    knight: { id: "knight", username: "Kai", role: "old-knight", alive: true, order: 1 },
    wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 2 },
    alice: { id: "alice", username: "Alice", role: "hunter", alive: true, order: 3 },
    girl: { id: "girl", username: "Lily", role: "little-girl", alive: true, order: 4 }
  };
  state.steps = [
    { id: "protect", kind: "old-knight-target", phase: "night", day: 3, actorMode: "role", role: "old-knight", actorId: "knight", required: true, prompt: "Protect" },
    { id: "look", kind: "seer-check", phase: "night", day: 3, actorMode: "role", role: "seer", actorId: "seer", required: true, prompt: "Look" },
    { id: "wolves", kind: "wolf-target", phase: "night", day: 3, actorMode: "wolves", required: true, prompt: "Attack" },
    { id: "peek", kind: "little-girl-check", phase: "night", day: 3, actorMode: "role", role: "little-girl", actorId: "girl", required: true, prompt: "Peek" }
  ];
  const gm = { ...host, userId: "gm", isHost: false };
  const choose = (value: Record<string, unknown>) => {
    assert.equal(werewolves.handle(state, gm, { type: "gm_action", value }, context), "save");
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    if (state.steps[0]?.kind === "seer-result") {
      werewolves.handle(state, gm, { type: "gm_action", value: { acknowledged: true } }, context);
      assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    }
  };
  choose({ targetId: "alice" });
  choose({ targetId: "alice" });
  choose({ targetId: "seer" });
  assert.deepEqual(state.nightVisits, [{ from: "knight", to: "alice" }, { from: "seer", to: "alice" }, { from: "wolf", to: "seer" }]);
  choose({ targetId: "seer" });
  const result = state.steps[0];
  assert.equal(result.kind, "little-girl-result");
  assert.deepEqual(result.data, { targetId: "seer", wentToIds: ["alice"], visitedByIds: ["wolf"] });
});

test("Little Girl sees only one random visitor when several players visited", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const state = snifferGame(false, false);
    state.seats.sniffer.role = "little-girl";
    state.seats.other = { id: "other", username: "Other", order: 2, alive: true, role: "hunter" };
    state.seats.third = { id: "third", username: "Third", order: 3, alive: true, role: "seer" };
    state.steps[0] = { ...state.steps[0], kind: "little-girl-check", role: "little-girl" };
    state.nightVisits = [{ from: "other", to: "target" }, { from: "third", to: "target" }, { from: "target", to: "other" }, { from: "target", to: "third" }];
    const gm = { ...host, userId: "gm", isHost: false };
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    const data = state.steps[0].data as { wentToIds: string[]; visitedByIds: string[] };
    assert.deepEqual(data.wentToIds, ["other", "third"]);
    assert.equal(data.visitedByIds.length, 1);
    assert.ok(["other", "third"].includes(data.visitedByIds[0]));
    seen.add(data.visitedByIds[0]);
  }
  assert.equal(seen.size, 2, "both visitors should be picked at some point");
});

test("Little Girl does not see the Cloaked Wolf leave or visit anyone", () => {
  const check = (targetId: string, nightVisits: { from: string; to: string }[]) => {
    const state = snifferGame(false, false);
    state.seats.sniffer.role = "little-girl";
    state.seats.cloak = { id: "cloak", username: "Cloak", order: 2, alive: true, role: "cloaked-wolf" };
    state.seats.other = { id: "other", username: "Other", order: 3, alive: true, role: "hunter" };
    state.steps[0] = { ...state.steps[0], kind: "little-girl-check", role: "little-girl", submissions: undefined };
    state.overrides[state.steps[0].id] = { targetId };
    state.nightVisits = nightVisits;
    const gm = { ...host, userId: "gm", isHost: false };
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    return state.steps[0].data as { targetId: string; wentToIds: string[]; visitedByIds: string[] };
  };
  // Visitors to the target: the Cloaked Wolf is never the one she sees.
  for (let i = 0; i < 20; i++) assert.deepEqual(check("target", [{ from: "cloak", to: "target" }, { from: "other", to: "target" }]).visitedByIds, ["other"]);
  assert.deepEqual(check("target", [{ from: "cloak", to: "target" }]).visitedByIds, []);
  // Checking the Cloaked Wolf: she does not see them leave.
  const onCloak = check("cloak", [{ from: "cloak", to: "other" }, { from: "other", to: "cloak" }]);
  assert.equal(onCloak.targetId, "cloak");
  assert.deepEqual(onCloak.wentToIds, []);
  assert.deepEqual(onCloak.visitedByIds, ["other"]);
});

test("the Bearman's bear ignores neighbours who die tonight", () => {
  for (const poisoned of [false, true]) {
    const state = playing();
    state.mayorId = "seer";
    state.settings.rolePool = ["bearman", "wise-wolf", "seer", "hunter"];
    state.seats = {
      bear: { id: "bear", username: "Bear", role: "bearman", alive: true, order: 0 },
      wolf: { id: "wolf", username: "Wolf", role: "wise-wolf", alive: true, order: 1 },
      seer: { id: "seer", username: "Sam", role: "seer", alive: true, order: 2 },
      hunter: { id: "hunter", username: "Hal", role: "hunter", alive: true, order: 3 }
    };
    state.night.poisonTarget = poisoned ? "wolf" : null;
    state.steps = [
      { id: "wake", kind: "dawn", phase: "day", day: 3, actorMode: "gm", prompt: "Wake up" },
      { id: "dawn", kind: "night-deaths", phase: "day", day: 3, actorMode: "gm", prompt: "Dawn" }
    ];
    const gm = { ...host, userId: "gm", isHost: false };
    assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
    assert.equal(state.steps[0].kind, "bearman-growl");
    const report = (werewolves.snapshot(state, "gm", new Set()).gmActions as { bearman: { growl: boolean; neighbors: string[] } }).bearman;
    assert.equal(report.growl, !poisoned);
    assert.deepEqual(report.neighbors, poisoned ? ["hunter", "seer"] : ["hunter", "wolf"]);
  }
});

test("plain Villagers and Werewolves can fill the pool several times; other roles cannot", () => {
  const state = werewolves.create();
  assert.equal(state.settings.rolePool.includes("villager"), false);
  assert.equal(state.settings.rolePool.includes("werewolf"), false);
  const admin = { ...host, isAdmin: true };
  const settings = { skipLynch: false, moonCards: false };
  assert.deepEqual(werewolves.handle(state, admin, { type: "configure", rolePool: ["seer", "seer"], wolfCount: 0, ...settings }, context),
    { error: "Only Villagers and Werewolves can be in the pool more than once." });
  const pool = ["werewolf", "werewolf", "villager", "villager", "villager"];
  assert.equal(werewolves.handle(state, admin, { type: "configure", rolePool: pool, wolfCount: 2, ...settings }, context), "save");
  assert.deepEqual(state.settings.rolePool, pool);

  for (const [order, id] of ["a", "b", "c", "d", "e"].entries()) state.seats[id] = { id, username: id, order, alive: true };
  state.gmId = "gm";
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, gm, { type: "start" }, context), "save");
  const roles = Object.values(state.seats).map(player => player.role).sort();
  assert.deepEqual(roles, ["villager", "villager", "villager", "werewolf", "werewolf"]);
});

test("migration keeps plain role copies and drops duplicate special roles", () => {
  const state = werewolves.create();
  state.settings.rolePool = ["villager", "villager", "seer", "seer", "werewolf"];
  werewolves.migrate?.(state);
  assert.deepEqual(state.settings.rolePool, ["villager", "villager", "seer", "werewolf"]);
});

// ---- Moon cards ----

test("the host chooses which Moon cards are in the pool; all are in it by default", () => {
  const all = ["ghost", "executioner", "strict-sentence", "mistrust", "in-need-of-aid", "buried", "good-manners", "guardian-spirit", "final-sentence", "convening-court"];
  const state = werewolves.create();
  assert.deepEqual(state.settings.moonPool, all);
  const admin = { ...host, isAdmin: true };
  const configure = (extra: object) => werewolves.handle(state, admin, {
    type: "configure", rolePool: ["werewolf", "villager", "villager"], wolfCount: 1, skipLynch: false, moonCards: true, ...extra
  }, context);

  assert.deepEqual(configure({ moonPool: ["full-moon"] }), { error: "Choose only cards from the Moon card list." });
  assert.deepEqual(configure({ moonPool: "buried" }), { error: "Choose only cards from the Moon card list." });
  assert.deepEqual(configure({ moonPool: [] }), { error: "Select at least one Moon card, or turn Moon cards off." });
  assert.deepEqual(state.settings.moonPool, all);
  assert.equal(configure({ moonPool: [], moonCards: false }), "save");
  assert.equal(configure({ moonPool: ["buried", "mistrust", "buried"] }), "save");
  assert.deepEqual(state.settings.moonPool, ["mistrust", "buried"]);
  assert.equal(configure({}), "save");
  assert.deepEqual(state.settings.moonPool, ["mistrust", "buried"]);

  for (const [order, id] of ["a", "b", "c"].entries()) state.seats[id] = { id, username: id, order, alive: true };
  state.gmId = "gm";
  assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "start" }, context), "save");
  assert.deepEqual([...state.moonDeck].sort(), ["buried", "mistrust"]);
});

test("roles can stay secret on death, which leaves the Buried card out", () => {
  const state = werewolves.create();
  assert.equal(state.settings.hideRolesOnDeath, false);
  const admin = { ...host, isAdmin: true };
  const configure = (extra: object) => werewolves.handle(state, admin, {
    type: "configure", rolePool: ["werewolf", "villager", "villager"], wolfCount: 1, skipLynch: false, moonCards: true, ...extra
  }, context);
  assert.notEqual(configure({ hideRolesOnDeath: "yes" }), "save");
  assert.deepEqual(configure({ hideRolesOnDeath: true, moonPool: ["buried"] }), { error: "Select at least one Moon card, or turn Moon cards off." });
  assert.equal(configure({ hideRolesOnDeath: true, moonPool: ["buried", "mistrust"] }), "save");
  assert.deepEqual(state.settings.moonPool, ["mistrust"]);

  for (const [order, id] of ["a", "b", "c"].entries()) state.seats[id] = { id, username: id, order, alive: true };
  state.gmId = "gm";
  state.settings.moonPool.push("buried");
  assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "start" }, context), "save");
  assert.deepEqual(state.moonDeck, ["mistrust"], "never in the deck");
  assert.equal(state.buried, true);

  state.mayorId = "b";
  state.steps = [
    { id: "death", kind: "death-reveal", phase: "day", day: 1, actorMode: "gm", prompt: "Death", targetId: "a", data: { reason: "Old Knight's Revenge" } },
    { id: "talk", kind: "discussion", phase: "day", day: 1, actorMode: "gm", prompt: "Talk" }
  ];
  assert.equal(werewolves.handle(state, { ...host, userId: "gm", isHost: false }, { type: "confirm_step" }, context), "save");
  const view = werewolves.snapshot(state, "b", new Set()) as any;
  const dead = view.seats.find((seat: any) => seat.id === "a");
  assert.equal(dead.alive, false);
  assert.equal(dead.role, undefined);
  assert.equal(dead.faction, undefined);
  assert.equal(view.deaths[0].role, undefined);
  assert.equal(view.deaths[0].reason, "killed during the night");
  assert.equal(state.events.at(-1), "a dies (killed during the night).");
  const gmView = werewolves.snapshot(state, "gm", new Set()) as any;
  assert.ok(gmView.seats.find((seat: any) => seat.id === "a").role, "the GM still sees the role");
  assert.equal(gmView.deaths[0].reason, "Old Knight's Revenge");
});

test("migration gives older lobbies every Moon card, also in step history", () => {
  const state = werewolves.create();
  delete (state.settings as any).moonPool;
  const before = structuredClone(state);
  state.stepHistory = [{ step: { id: "old", kind: "dawn" } as never, submissions: {}, override: null, chosen: null, names: {}, before }];
  werewolves.migrate?.(state);
  assert.equal(state.settings.moonPool.length, 10);
  assert.equal(state.stepHistory?.[0].before?.settings.moonPool.length, 10);
});

test("migration turns a newly added Moon card on once", () => {
  const state = werewolves.create();
  state.settings.moonPool = ["ghost", "buried"];
  delete (state as any).knownMoonCards;
  werewolves.migrate?.(state);
  assert.deepEqual(state.settings.moonPool, ["ghost", "buried", "guardian-spirit", "final-sentence", "convening-court"]);
  state.settings.moonPool = ["ghost"];
  werewolves.migrate?.(state);
  assert.deepEqual(state.settings.moonPool, ["ghost"], "a card the host turned off stays off");
});

function moonDay(card: string | null) {
  const state = playing();
  state.settings.moonCards = true;
  state.day = 2;
  state.seats = {
    a: { id: "a", username: "A", order: 0, alive: true, role: "villager" },
    b: { id: "b", username: "B", order: 1, alive: true, role: "villager" },
    c: { id: "c", username: "C", order: 2, alive: true, role: "seer" },
    d: { id: "d", username: "D", order: 3, alive: true, role: "werewolf" },
    e: { id: "e", username: "E", order: 4, alive: true, role: "werewolf" }
  };
  state.mayorId = "a";
  state.moonDeck = card ? [card as never] : [];
  state.moonOffers = card ? [card as never] : [];
  const day = (id: string, kind: string, actorMode = "gm", extra: Record<string, unknown> = {}) =>
    ({ id, kind, phase: "day" as const, day: 2, actorMode: actorMode as never, prompt: kind, ...extra });
  state.steps = [
    day("moon", "moon-offer", "mayor", { required: true }),
    day("talk", "discussion"),
    day("lynch", "lynch-start")
  ];
  return state;
}
type MoonState = ReturnType<typeof moonDay>;
const moonGM = { ...host, userId: "gm", isHost: false };
const player = (id: string) => ({ ...host, userId: id, username: id.toUpperCase(), isHost: false });
const confirmStep = (state: MoonState) => werewolves.handle(state, moonGM, { type: "confirm_step" }, context);
const chooseCard = (state: MoonState, card: string) => {
  assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { card } }, context), "save");
  assert.equal(confirmStep(state), "save");
};
const castVotes = (state: MoonState, votes: Record<string, Record<string, unknown>>) => {
  for (const [id, value] of Object.entries(votes)) {
    assert.equal(werewolves.handle(state, player(id), { type: "select_action", value }, context), "save", id);
  }
};

test("a chosen Moon card leaves the deck and only offered cards can be chosen", () => {
  const state = moonDay("buried");
  state.moonDeck = ["buried", "ghost"];
  assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { card: "ghost" } }, context), "save");
  assert.deepEqual(confirmStep(state), { error: "A choice needs attention: Choose one of the offered Moon cards." });
  chooseCard(state, "buried");
  assert.deepEqual(state.moonDeck, ["ghost"]);
  assert.equal(state.currentMoon, "buried");
  assert.equal(state.buried, true);
});

function ghostDay() {
  const state = moonDay("ghost");
  for (const [order, id] of ["x", "y"].entries()) {
    state.seats[id] = { id, username: id.toUpperCase(), order: 9 + order, alive: false, role: "villager" };
    state.deaths.push({ userId: id, reason: "Werewolves", order } as never);
  }
  chooseCard(state, "ghost");
  return state;
}
const act = (state: MoonState, id: string, value: object) => werewolves.handle(state, player(id), { type: "select_action", value }, context);
const gmAct = (state: MoonState, value: object) => werewolves.handle(state, moonGM, { type: "gm_action", value }, context);
const ghostMessageFor = (state: MoonState, viewer: string) => werewolves.snapshot(state, viewer, new Set()).ghostMessage;

test("Ghost: a dead player of the mayor's choosing sends the village 1 to 5 role symbols", () => {
  const state = ghostDay();
  assert.equal(state.steps[0].kind, "ghost-choice");
  assert.notEqual(confirmStep(state), "save", "the mayor must choose first");
  assert.equal(act(state, "b", { targetId: "y" }), "ignore");
  assert.deepEqual(act(state, "a", { targetId: "d" }), { error: "Choose a dead player as the ghost." });
  assert.equal(act(state, "a", { targetId: "y" }), "save");
  assert.equal(confirmStep(state), "save");

  assert.equal(state.steps[0].kind, "ghost-message");
  assert.equal(werewolves.snapshot(state, "y", new Set()).canAct, true);
  assert.equal(werewolves.snapshot(state, "x", new Set()).canAct, false);
  assert.equal(act(state, "x", { symbols: ["seer"] }), "ignore");
  assert.equal(act(state, "a", { symbols: ["seer"] }), "ignore");
  for (const symbols of [["nobody"], Array(6).fill("seer"), "seer"]) assert.notEqual(act(state, "y", { symbols }), "save");
  assert.notEqual(gmAct(state, { symbols: Array(6).fill("seer") }), "save");
  assert.notEqual(confirmStep(state), "save", "the ghost must send something");

  assert.equal(act(state, "y", { symbols: ["seer"] }), "save");
  assert.equal(act(state, "y", { symbols: [] }), "save");
  assert.notEqual(confirmStep(state), "save", "removing every symbol clears the message");
  const symbols = ["little-girl", "hunter", "big-bad-wolf", "hunter", "judge"];
  assert.equal(act(state, "y", { symbols }), "save");
  assert.equal(ghostMessageFor(state, "b"), null);
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(ghostMessageFor(state, "b"), { ghostId: "y", username: "Y", symbols });
  assert.ok(state.events.includes("The ghost of Y sends a message: Little Girl · Hunter · Big Bad Wolf · Hunter · Judge."));
  assert.equal(state.steps[0].kind, "discussion");
});

test("Ghost: is offered on the morning after the first death", () => {
  const state = moonDay("ghost");
  state.night.wolfTarget = "b";
  state.steps = [{ id: "deaths", kind: "night-deaths", phase: "day", day: 2, actorMode: "gm", prompt: "Deaths" }];
  for (let i = 0; i < 10 && state.steps[0].kind !== "moon-offer"; i++) assert.equal(confirmStep(state), "save");
  assert.equal(state.seats.b.alive, false);
  assert.deepEqual(state.moonOffers, ["ghost"]);
  assert.deepEqual(state.steps[0].data?.offers, ["ghost"]);
});

test("Ghost: the GM can record both choices and clear the message again", () => {
  const state = ghostDay();
  assert.deepEqual(gmAct(state, { targetId: "a" }), { error: "Choose a dead player as the ghost." });
  assert.equal(gmAct(state, { targetId: "x" }), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(gmAct(state, { symbols: ["fool"] }), "save");
  assert.equal(gmAct(state, { symbols: [] }), "save");
  assert.notEqual(confirmStep(state), "save");
  assert.equal(gmAct(state, { symbols: ["fool"] }), "save");
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.ghostMessage, { ghostId: "x", symbols: ["fool"] });
});

test("Ghost: going back to the mayor's choice asks for a new message", () => {
  const state = ghostDay();
  gmAct(state, { targetId: "x" });
  confirmStep(state);
  gmAct(state, { symbols: ["fool"] });
  confirmStep(state);
  assert.equal(werewolves.handle(state, moonGM, {
    type: "rewind", historyStepId: state.stepHistory!.find(entry => entry.step.kind === "ghost-choice")!.step.id
  }, context), "save");
  assert.equal(state.ghostMessage, null);
  assert.equal(state.steps[0].kind, "ghost-choice");
  gmAct(state, { targetId: "y" });
  confirmStep(state);
  assert.deepEqual(state.steps.map(step => step.kind), ["ghost-message", "discussion", "lynch-start"]);
  assert.equal(state.steps[0].actorId, "y");
});

test("Guardian Spirit: the ghost gives tips to the four roles during the coming night only", () => {
  const state = moonDay("guardian-spirit");
  state.seats.b.role = "guard";
  state.settings.rolePool = ["guard", "seer", "villager", "werewolf", "werewolf"];
  state.seats.x = { id: "x", username: "X", order: 9, alive: false, role: "villager" };
  state.deaths.push({ userId: "x", reason: "Werewolves", order: 0 } as never);
  const tip = (id: string, targetId: unknown) => werewolves.handle(state, player(id), { type: "spirit_tip", targetId }, context);
  const turn = (id: string) => werewolves.snapshot(state, id, new Set()).spiritTurn as any;

  chooseCard(state, "guardian-spirit");
  assert.equal(state.steps[0].kind, "spirit-choice");
  assert.deepEqual(act(state, "a", { targetId: "c" }), { error: "Choose a dead player as the ghost." });
  assert.equal(act(state, "a", { targetId: "x" }), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "discussion");
  assert.deepEqual(werewolves.snapshot(state, "c", new Set()).guardianSpirit, { id: "x", username: "X" });
  assert.equal(tip("x", "d"), "ignore", "no tips during the day");

  state.steps = [{ id: "end", kind: "day-end", phase: "day", day: 2, actorMode: "gm", prompt: "End" }];
  assert.equal(confirmStep(state), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "guard-check");
  assert.deepEqual(turn("x").optionIds, ["a", "c", "d", "e"]);
  assert.equal(tip("a", "d"), "ignore");
  assert.notEqual(tip("x", "b"), "save", "the Guard cannot choose themself");
  assert.equal(tip("x", "d"), "save");
  assert.equal(turn("b").targetId, "d");
  assert.equal(turn("gm").targetId, "d");
  assert.equal(turn("a"), null, "others do not see the tip");
  assert.equal(turn("c"), null);
  assert.equal(tip("x", null), "save");
  assert.equal(turn("b").targetId, null);
  assert.equal(werewolves.handle(state, moonGM, { type: "spirit_tip", targetId: "e" }, context), "save");
  assert.equal(turn("b").targetId, "e");
  assert.notEqual(confirmStep(state), "save", "a tip is not a choice");
  assert.equal(act(state, "b", { targetId: "a" }), "save", "the tip is not binding");
  assert.equal(confirmStep(state), "save");
  assert.equal(turn("x"), null);
  gmAct(state, { acknowledged: true });
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "seer-check");
  assert.equal(turn("c").targetId, null, "the Guard's tip does not carry over");

  state.steps = [{ id: "deaths", kind: "night-deaths", phase: "day", day: 3, actorMode: "gm", prompt: "Deaths" }];
  assert.equal(confirmStep(state), "save");
  assert.equal(state.guardianSpirit, null);
});

test("Guardian Spirit: is offered only with someone dead and a role to tip", () => {
  const offered = (change: (state: MoonState) => void) => {
    const state = moonDay("guardian-spirit");
    state.settings.rolePool = ["seer", "villager", "villager", "werewolf", "werewolf"];
    state.seats.x = { id: "x", username: "X", order: 9, alive: false, role: "villager" };
    state.deaths.push({ userId: "x", reason: "Werewolves", order: 0 } as never);
    change(state);
    state.steps = [{ id: "deaths", kind: "night-deaths", phase: "day", day: 2, actorMode: "gm", prompt: "Deaths" }];
    confirmStep(state);
    confirmStep(state);
    return state.moonOffers.includes("guardian-spirit");
  };
  assert.equal(offered(() => {}), true);
  assert.equal(offered(state => { delete state.seats.x; state.deaths = []; }), false);
  assert.equal(offered(state => { state.seats.c.alive = false; state.seats.c.publiclyRevealed = true; }), false);
  assert.equal(offered(state => { state.seats.c.alive = false; }), true, "leaving it out would reveal that the Seer secretly died");
  assert.equal(offered(state => { state.seats.c.role = "villager"; }), true, "an undealt Seer is not dead");
  assert.equal(offered(state => { state.seats.c.role = "villager"; state.settings.rolePool[0] = "villager"; }), false);
  assert.equal(offered(state => { state.villagerAbilitiesLost = true; }), false);
});

test("Executioner replaces the lynch vote instead of starting straight away", () => {
  const state = moonDay("executioner");
  chooseCard(state, "executioner");
  assert.deepEqual(state.steps.map(step => step.kind), ["discussion", "lynch-start"]);
  assert.equal(confirmStep(state), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "executioner-vote");
  castVotes(state, { a: { targetId: "c" }, b: { targetId: "c" }, c: { targetId: "b" }, d: { targetId: "c" }, e: { targetId: "b" } });
  assert.equal(confirmStep(state), "save");
  assert.equal(state.executionerId, "c");
  assert.equal(state.steps[0].kind, "executioner-lynch");
  // The executioner may lynch themselves; here they change their mind.
  assert.equal(werewolves.handle(state, player("c"), { type: "select_action", value: { targetId: "c" } }, context), "save");
  assert.equal(werewolves.handle(state, player("c"), { type: "select_action", value: { targetId: "d" } }, context), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "lynch-result");
  // After the death and the win check the day ends: there is no second, regular lynch.
  for (let i = 0; i < 6 && !state.nightActive; i++) {
    assert.notEqual(state.steps[0].kind, "lynch-start");
    assert.notEqual(state.steps[0].kind, "lynch-spare");
    assert.equal(confirmStep(state), "save");
  }
  assert.equal(state.seats.d.alive, false);
  assert.equal(state.nightActive, true);
});

test("Executioner cannot get stuck: a GM pick or an empty vote still leads to an executioner", () => {
  const picked = moonDay("executioner");
  chooseCard(picked, "executioner");
  confirmStep(picked);
  confirmStep(picked);
  assert.equal(werewolves.handle(picked, moonGM, { type: "gm_action", value: { targetId: "b" } }, context), "save");
  assert.equal(confirmStep(picked), "save");
  assert.equal(picked.executionerId, "b");
  assert.equal(picked.steps[0].kind, "executioner-lynch");

  const empty = moonDay("executioner");
  chooseCard(empty, "executioner");
  confirmStep(empty);
  confirmStep(empty);
  empty.steps[0].required = false;
  assert.equal(confirmStep(empty), "save");
  assert.equal(empty.steps[0].kind, "executioner-tie");
  assert.deepEqual([...(empty.steps[0].data?.candidates as string[])].sort(), ["a", "b", "c", "d", "e"]);
  assert.equal(werewolves.handle(empty, player("a"), { type: "select_action", value: { targetId: "e" } }, context), "save");
  assert.equal(confirmStep(empty), "save");
  assert.equal(empty.executionerId, "e");
});

test("Mistrust replaces the lynch vote and its check ends the day", () => {
  const state = moonDay("mistrust");
  chooseCard(state, "mistrust");
  assert.deepEqual(state.steps.map(step => step.kind), ["discussion", "lynch-start"]);
  confirmStep(state);
  confirmStep(state);
  assert.equal(state.steps[0].kind, "mistrust-vote");
  castVotes(state, {
    a: { targetIds: ["b", "c"] }, b: { targetIds: ["a", "c"] }, c: { targetIds: ["a", "b"] },
    d: { targetIds: ["a", "b"] }, e: { targetIds: ["a", "d"] }
  });
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "mistrust-resolve");
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.steps.map(step => step.kind), ["death-reveal", "day-check-after-mistrust"]);
  confirmStep(state);
  assert.equal(state.seats.e.alive, false);
  assert.equal(confirmStep(state), "save");
  assert.equal(state.nightActive, true, "no regular lynch follows Mistrust");
});

test("Good Manners: the GM records interrupters before the vote, and the mayor makes their lynch choice", () => {
  const state = moonDay("good-manners");
  state.settings.skipLynch = true;
  state.steps.splice(2, 0, { id: "skip", kind: "skip-vote", phase: "day", day: 2, actorMode: "living", prompt: "Skip?", required: true });
  chooseCard(state, "good-manners");
  assert.deepEqual(state.steps.map(step => step.kind), ["moon-applied", "discussion", "good-manners-violation", "skip-vote", "lynch-start"]);
  assert.match(state.steps[1].prompt, /instead of an open discussion/);
  confirmStep(state);
  confirmStep(state);
  assert.equal(werewolves.handle(state, moonGM, { type: "gm_action", value: { targetIds: ["b", "c"] } }, context), "save");
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.interruptedIds, ["b", "c"]);
  assert.ok(state.events.some(event => event.includes("B, C interrupted")));

  // Interrupters do not vote on skipping the lynch.
  assert.equal(werewolves.handle(state, player("b"), { type: "select_action", value: { skip: false } }, context), "ignore");
  castVotes(state, { a: { skip: false }, d: { skip: false }, e: { skip: false } });
  assert.equal(confirmStep(state), "save");
  assert.equal(confirmStep(state), "save");

  // Walk the lynch: on an interrupter's turn only the mayor may choose.
  let checkedTurn = false;
  for (let i = 0; i < 6 && state.steps[0]?.kind === "lynch-spare"; i++) {
    const voter = state.steps[0].voterId!;
    const target = state.lynchRemaining.find(id => id !== voter)!;
    if (state.interruptedIds.includes(voter)) {
      checkedTurn = true;
      assert.equal(werewolves.handle(state, player(voter), { type: "select_action", value: { targetId: target } }, context), "ignore");
      assert.equal(werewolves.snapshot(state, voter, new Set()).canAct, false);
      assert.equal(werewolves.snapshot(state, "a", new Set()).canAct, true);
      assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { targetId: target } }, context), "save");
      assert.deepEqual(werewolves.snapshot(state, "a", new Set()).action, { targetId: target, userId: voter });
    } else {
      assert.equal(werewolves.handle(state, player(voter), { type: "select_action", value: { targetId: target } }, context), "save");
    }
    assert.equal(confirmStep(state), "save");
  }
  assert.equal(checkedTurn, true);
});

test("In Need of Aid: the mayor cannot send themselves away", () => {
  const state = moonDay("in-need-of-aid");
  chooseCard(state, "in-need-of-aid");
  assert.equal(state.steps[0].kind, "aid-target");
  assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { targetId: "a" } }, context), "save");
  assert.deepEqual(confirmStep(state), { error: "A choice needs attention: The mayor cannot send themselves away." });
  assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { targetId: "d" } }, context), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.absentId, "d");
  assert.equal(werewolves.snapshot(state, "d", new Set()).canAct, false);
});

/** Confirms GM steps until the given kind is up; new mayors are picked from the living. */
function advanceTo(state: MoonState, kind: string) {
  for (let i = 0; i < 12 && state.steps[0]?.kind !== kind; i++) {
    if (state.steps[0].kind === "new-mayor") gmAct(state, { targetId: Object.values(state.seats).find(seat => seat.alive && seat.role !== "fool")!.id });
    assert.equal(confirmStep(state), "save", state.steps[0].kind);
  }
  assert.equal(state.steps[0]?.kind, kind);
}
function sentence(victim: string, change: (state: MoonState) => void = () => {}) {
  const state = moonDay("final-sentence");
  chooseCard(state, "final-sentence");
  assert.equal(state.steps[0].kind, "moon-applied");
  change(state);
  state.steps = [{ id: "result", kind: "lynch-result", phase: "day", day: 2, actorMode: "gm", prompt: "Result", targetId: victim, required: true }];
  return state;
}

test("Final Sentence: the mayor dies after the lynching of anyone but a Werewolf", () => {
  const state = sentence("b");
  assert.ok((werewolves.snapshot(state, "gm", new Set()).gmActions as any).lynchOutcome.following.includes("The mayor dies (Final Sentence)"));
  advanceTo(state, "final-sentence");
  assert.equal(state.seats.b.alive, false);
  assert.equal(state.seats.a.alive, true);
  advanceTo(state, "day-check-after-lynch");
  assert.equal(state.seats.a.alive, false);
  assert.equal(state.deaths.find(death => death.userId === "a")?.reason, "Final Sentence");
  assert.notEqual(state.mayorId, "a");

  const wolf = sentence("d");
  advanceTo(wolf, "day-check-after-lynch");
  assert.equal(wolf.seats.a.alive, true);
  assert.equal(wolf.mayorId, "a");

  const fool = sentence("b", state => { state.seats.b.role = "fool"; });
  advanceTo(fool, "day-check-after-lynch");
  assert.equal(fool.seats.a.alive, false, "the Fool is not a Werewolf either");
});

test("Final Sentence: nobody extra dies when the mayor was lynched, already died, or the lynch is skipped", () => {
  const mayor = sentence("a");
  advanceTo(mayor, "day-check-after-lynch");
  assert.deepEqual(mayor.deaths.map(death => death.userId), ["a"]);

  const lovers = sentence("b", state => { state.lovers = ["a", "b"]; });
  advanceTo(lovers, "day-check-after-lynch");
  assert.deepEqual(lovers.deaths.map(death => [death.userId, death.reason]), [["b", "lynching"], ["a", "heartbreak"]]);

  const skipped = sentence("b");
  skipped.steps = [
    { id: "skip", kind: "skip-vote", phase: "day", day: 2, actorMode: "living", prompt: "Skip", required: true },
    { id: "lynch", kind: "lynch-start", phase: "day", day: 2, actorMode: "gm", prompt: "Lynch" }
  ];
  castVotes(skipped, Object.fromEntries(["a", "b", "c", "d", "e"].map(id => [id, { skip: true }])));
  for (let i = 0; i < 4 && !skipped.nightActive; i++) assert.equal(confirmStep(skipped), "save");
  assert.equal(skipped.nightActive, true);
  assert.equal(skipped.seats.a.alive, true);
});

/** Walks the lynch vote until a and b remain, with c, d and e spared. */
function courtDay() {
  const state = moonDay("convening-court");
  chooseCard(state, "convening-court");
  advanceTo(state, "lynch-start");
  assert.equal(confirmStep(state), "save");
  for (const [voter, spared] of [["a", "c"], ["c", "d"], ["d", "e"]]) {
    assert.equal(state.steps[0].kind, "lynch-spare");
    castVotes(state, { [voter]: { targetId: spared } });
    assert.equal(confirmStep(state), "save");
  }
  return state;
}

test("Convening Court: the last two suspects get advocates and the others vote, with the mayor breaking a tie", () => {
  const state = courtDay();
  assert.equal(state.steps[0].kind, "court-advocate");
  assert.equal(state.steps[0].voterId, "a");
  assert.notEqual(act(state, "a", { targetId: "b" }), "save", "a suspect cannot be an advocate");
  assert.equal(act(state, "b", { targetId: "c" }), "ignore");
  assert.equal(act(state, "a", { targetId: "c" }), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].voterId, "b");
  assert.notEqual(act(state, "b", { targetId: "c" }), "save", "an advocate has one client");
  assert.equal(act(state, "b", { targetId: "d" }), "save");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "court-plea");
  assert.match(state.steps[0].prompt, /C for A, then D for B/);
  assert.deepEqual(werewolves.snapshot(state, "e", new Set()).court, { suspects: ["a", "b"], advocates: { a: "c", b: "d" } });
  assert.equal(confirmStep(state), "save");

  assert.equal(state.steps[0].kind, "court-vote");
  assert.equal(act(state, "a", { targetId: "b" }), "ignore", "suspects do not vote");
  assert.notEqual(act(state, "c", { targetId: "e" }), "save");
  castVotes(state, { c: { targetId: "b" }, d: { targetId: "a" } });
  assert.notEqual(confirmStep(state), "save", "everyone must vote");
  const tied = structuredClone(state);
  castVotes(state, { e: { targetId: "a" } });
  assert.equal(confirmStep(state), "save");
  assert.ok(state.events.includes("The court convicts A (A 2, B 1)."));
  assert.equal(state.steps[0].kind, "lynch-result");
  assert.equal(state.steps[0].targetId, "a");
  advanceTo(state, "day-check-after-lynch");
  assert.deepEqual(state.deaths.map(death => death.userId), ["a"]);

  // With one voter away the votes are even, and the mayor decides although they are a suspect.
  tied.absentId = "e";
  tied.absentThroughNight = 2;
  assert.equal(confirmStep(tied), "save");
  assert.equal(tied.steps[0].kind, "court-tie");
  assert.equal(act(tied, "c", { targetId: "a" }), "ignore");
  assert.notEqual(act(tied, "a", { targetId: "c" }), "save");
  assert.equal(act(tied, "a", { targetId: "b" }), "save");
  assert.equal(confirmStep(tied), "save");
  assert.equal(tied.steps[0].kind, "lynch-result");
  assert.equal(tied.steps[0].targetId, "b");
});

test("Convening Court needs 5 living players, both to be offered and to take place", () => {
  const offered = (dead: boolean) => {
    const state = moonDay("convening-court");
    if (dead) state.seats.b.alive = false;
    state.steps = [{ id: "deaths", kind: "night-deaths", phase: "day", day: 2, actorMode: "gm", prompt: "Deaths" }];
    advanceTo(state, "moon-offer");
    return state.moonOffers.includes("convening-court");
  };
  assert.equal(offered(false), true);
  assert.equal(offered(true), false);

  const state = moonDay("convening-court");
  chooseCard(state, "convening-court");
  state.seats.e.alive = false;
  advanceTo(state, "lynch-spare");
  assert.equal(state.currentMoon, null);
  assert.ok(state.events.some(event => event.includes("Convening Court is cancelled")));
  for (const [voter, spared] of [["a", "c"], ["c", "d"], ["d", "b"]]) {
    castVotes(state, { [voter]: { targetId: spared } });
    assert.equal(confirmStep(state), "save");
  }
  assert.equal(state.steps[0].kind, "lynch-result");
  assert.equal(state.steps[0].targetId, "a");
});

test("Strict Sentence checks for a win before the second lynch", () => {
  const state = moonDay("strict-sentence");
  state.seats = {
    a: { id: "a", username: "A", order: 0, alive: true, role: "villager" },
    b: { id: "b", username: "B", order: 1, alive: true, role: "villager" },
    c: { id: "c", username: "C", order: 2, alive: true, role: "villager" },
    d: { id: "d", username: "D", order: 3, alive: true, role: "werewolf" }
  };
  state.currentMoon = "strict-sentence";
  state.steps = [{ id: "kill", kind: "lynch-kill", phase: "day", day: 2, actorMode: "gm", prompt: "Kill", targetId: "b", required: true }];
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.steps.map(step => step.kind), ["death-reveal", "day-check-after-first-lynch", "strict-sentence-check"]);
  confirmStep(state);
  assert.equal(confirmStep(state), "save");
  assert.equal(state.phase, "playing");
  assert.equal(state.steps[0].kind, "strict-sentence-check");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "lynch-start", "the second lynch follows");
  assert.equal(confirmStep(state), "save");
  assert.equal(state.steps[0].kind, "lynch-spare");

  // When the first lynch ends the game, there is no second lynch.
  const over = moonDay("strict-sentence");
  over.seats = {
    a: { id: "a", username: "A", order: 0, alive: true, role: "villager" },
    d: { id: "d", username: "D", order: 3, alive: true, role: "werewolf" }
  };
  over.mayorId = "d";
  over.currentMoon = "strict-sentence";
  over.steps = [{ id: "kill", kind: "lynch-kill", phase: "day", day: 2, actorMode: "gm", prompt: "Kill", targetId: "a", required: true }];
  confirmStep(over);
  confirmStep(over);
  assert.equal(confirmStep(over), "save");
  assert.equal(over.phase, "results");
  assert.equal(over.winner, "werewolves");
});

test("the Wolfchild cannot imitate themself", () => {
  const state = snifferGame(false, false);
  state.seats.sniffer.role = "wolfchild";
  state.steps = [{ id: "imitate", kind: "wolfchild-target", phase: "night", day: 3, actorMode: "role", actorId: "sniffer", role: "wolfchild", required: true, prompt: "Imitate" }];
  state.submissions = {};
  assert.equal(werewolves.handle(state, player("sniffer"), { type: "select_action", value: { targetId: "sniffer" } }, context), "save");
  assert.deepEqual(werewolves.handle(state, moonGM, { type: "confirm_step" }, context), { error: "Sniffer choice needs attention: You must choose another player." });
  assert.equal(state.wolfchildTarget, null);
  // The GM cannot record it on their behalf either.
  assert.equal(typeof werewolves.handle(state, moonGM, { type: "gm_action", value: { targetId: "sniffer" } }, context), "object");
  assert.equal(werewolves.handle(state, player("sniffer"), { type: "select_action", value: { targetId: "target" } }, context), "save");
  assert.equal(werewolves.handle(state, moonGM, { type: "confirm_step" }, context), "save");
  assert.equal(state.wolfchildTarget, "target");
});

test("the mayor must choose an offered Moon card and cannot pass", () => {
  const state = moonDay("buried");
  assert.notEqual(confirmStep(state), "save", "a choice is required");
  assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { pass: true } }, context), "save");
  assert.notEqual(confirmStep(state), "save", "passing is not a choice");
  assert.equal(typeof werewolves.handle(state, moonGM, { type: "gm_action", value: { pass: true } }, context), "object");
  assert.equal(state.steps[0].kind, "moon-offer");
  chooseCard(state, "buried");
  assert.equal(state.currentMoon, "buried");
});

test("Moon cards carry a condition only when they have one", () => {
  const catalog = werewolves.snapshot(moonDay("buried"), "a", new Set()).moonCatalog as { id: string; condition?: string }[];
  assert.deepEqual(Object.fromEntries(catalog.filter(card => card.condition).map(card => [card.id, card.condition])), {
    ghost: "Offered only if someone is dead.",
    executioner: "Replaces the lynch vote.",
    mistrust: "Replaces the lynch vote.",
    "good-manners": "Replaces the discussion.",
    "guardian-spirit": "Offered only if someone is dead, and the Seer, Little Girl, Old Knight or Guard is in the pool and not known to be dead.",
    "convening-court": "Replaces the lynch vote. Offered only with 5 or more players alive."
  });
});

test("the mayor is offered two Moon cards, or the last one when only one is left", () => {
  const offersFor = (deck: string[]) => {
    const state = moonDay("buried");
    state.moonDeck = deck as never;
    state.steps = [{ id: "deaths", kind: "night-deaths", phase: "day", day: 2, actorMode: "gm", prompt: "Deaths" }];
    assert.equal(confirmStep(state), "save");
    assert.equal(state.steps[0].kind, "day-check");
    assert.equal(confirmStep(state), "save");
    assert.equal(state.steps[0].kind, "moon-offer");
    assert.equal(state.steps[0].required, true);
    assert.deepEqual(state.steps[0].data?.offers, state.moonOffers);
    return state.moonOffers;
  };
  const deck = ["executioner", "mistrust", "buried", "good-manners"];
  const offers = offersFor(deck);
  assert.equal(new Set(offers).size, 2);
  assert.ok(offers.every(card => deck.includes(card)));
  assert.deepEqual(offersFor(["buried"]), ["buried"]);
  // Nobody has died, so Ghost is not offered.
  assert.deepEqual(offersFor(["ghost", "mistrust"]), ["mistrust"]);
});

test("Mistrust accepts one or two friends, never more, and deselecting all clears the vote", () => {
  const state = moonDay("mistrust");
  state.steps = [{ id: "vote", kind: "mistrust-vote", phase: "day", day: 2, actorMode: "living", prompt: "Friends", required: true }];
  const gmVote = (targetIds: string[]) => werewolves.handle(state, moonGM, { type: "gm_action", value: { forUserId: "a", vote: { targetIds } } }, context);
  assert.equal(gmVote(["b"]), "save");
  assert.equal(gmVote(["b", "c"]), "save");
  for (const invalid of [["b", "c", "d"], ["b", "b"], ["a"]]) assert.equal(typeof gmVote(invalid), "object", invalid.join());
  assert.deepEqual(state.submissions.vote.a.targetIds, ["b", "c"]);
  assert.equal(gmVote([]), "save");
  assert.equal(state.submissions.vote.a, undefined);
  castVotes(state, { a: { targetIds: ["b"] }, b: { targetIds: ["a"] }, c: { targetIds: ["d"] }, d: { targetIds: ["c", "a"] }, e: { targetIds: ["a"] } });
  castVotes(state, { e: { targetIds: [] } });
  assert.notEqual(confirmStep(state), "save", "a cleared vote still has to be cast");
  castVotes(state, { e: { targetIds: ["a"] } });
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.actions.mistrustPending, { victims: ["e"] });
});

// ---- Defiler ----

function defilerNight() {
  const state = moonDay(null);
  state.settings.moonCards = false;
  state.day = 1;
  state.firstNight = true;
  state.settings.rolePool = ["defiler", "throatcutter", "bearman", "villager", "seer"];
  for (const [id, role] of Object.entries({ a: "villager", b: "bearman", c: "seer", d: "defiler", e: "throatcutter" } as const)) state.seats[id].role = role;
  state.steps = [{ id: "town", kind: "town-name", phase: "before-first-night", day: 1, actorMode: "mayor", prompt: "Name", required: true }];
  assert.equal(werewolves.handle(state, player("a"), { type: "select_action", value: { name: "Town" } }, context), "save");
  assert.equal(confirmStep(state), "save");
  return state;
}
const smellySeats = (state: MoonState, viewer: string) =>
  (werewolves.snapshot(state, viewer, new Set()).seats as { id: string; smelly: boolean }[]).filter(seat => seat.smelly).map(seat => seat.id);

test("the Defiler marks two others on the first night and all three are revealed after the bear", () => {
  const state = defilerNight();
  const night = state.steps.map(step => step.kind);
  assert.equal(night[night.indexOf("silence-target") + 1], "defiler-mark");
  state.steps = state.steps.slice(night.indexOf("defiler-mark"));

  const choose = (targetIds: string[]) => werewolves.handle(state, player("d"), { type: "select_action", value: { targetIds } }, context);
  assert.notEqual(confirmStep(state), "save", "the Defiler must choose");
  for (const invalid of [["a"], ["a", "a"], ["a", "d"]]) {
    assert.equal(choose(invalid), "save");
    assert.notEqual(confirmStep(state), "save", invalid.join());
  }
  assert.equal(typeof choose(["a", "b", "c"]), "object", "never more than two");
  // The GM may record the choice one player at a time, but only confirm it when complete.
  const gmChoose = (targetIds: string[]) => werewolves.handle(state, moonGM, { type: "gm_action", value: { targetIds } }, context);
  assert.equal(gmChoose(["c"]), "save");
  assert.notEqual(confirmStep(state), "save");
  assert.equal(typeof gmChoose(["d"]), "object", "not the Defiler themself");
  // A fellow Werewolf is allowed.
  assert.equal(choose(["e", "a"]), "save");
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.smellyIds, ["d", "e", "a"]);

  while (state.steps[0].kind !== "dawn") state.steps.shift();
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.steps.slice(0, 3).map(step => step.kind), ["bearman-growl", "smelly-reveal", "night-deaths"]);
  assert.equal(confirmStep(state), "save");
  assert.deepEqual(state.steps[0].data, { targetIds: ["a", "d", "e"] }, "in seat order, so the Defiler does not stand out");
  assert.equal("data" in (werewolves.snapshot(state, "b", new Set()).publicStep as object), false);
  for (const viewer of ["gm", "a", "d", "spectator"]) assert.deepEqual(smellySeats(state, viewer), [], "not public yet");
  assert.equal(JSON.stringify(werewolves.snapshot(state, "b", new Set()).publicStep).includes("A, D and E"), false);
  assert.equal(confirmStep(state), "save");
  assert.ok(state.events.includes("A, D and E are smelly!"));
  for (const viewer of ["gm", "a", "b", "spectator"]) assert.deepEqual(smellySeats(state, viewer), ["a", "d", "e"]);
  // It stays public after death and on later days, without giving away the Defiler's role.
  state.seats.a.alive = false;
  state.day = 4;
  assert.deepEqual(smellySeats(state, "b"), ["a", "d", "e"]);
  const seats = werewolves.snapshot(state, "b", new Set()).seats as { id: string; role?: string }[];
  assert.equal(seats.find(seat => seat.id === "d")?.role, undefined);
});

test("the Defiler has no step or reveal after the first night, and is only pretended when not dealt", () => {
  const later = defilerNight();
  later.smellyIds = ["d", "a", "c"];
  later.smellyRevealed = true;
  later.steps = [{ id: "end", kind: "day-end", phase: "day", day: 1, actorMode: "gm", prompt: "End" }];
  assert.equal(confirmStep(later), "save");
  assert.equal(later.steps.some(step => step.kind === "defiler-mark" || step.role === "defiler"), false);
  while (later.steps[0].kind !== "dawn") later.steps.shift();
  assert.equal(confirmStep(later), "save");
  assert.equal(later.steps.some(step => step.kind === "smelly-reveal"), false);

  const undealt = moonDay(null);
  undealt.day = 1;
  undealt.firstNight = true;
  undealt.settings.rolePool = ["defiler", "werewolf", "villager"];
  undealt.steps = [{ id: "town", kind: "town-name", phase: "before-first-night", day: 1, actorMode: "mayor", prompt: "Name", required: true }];
  werewolves.handle(undealt, player("a"), { type: "select_action", value: { name: "Town" } }, context);
  assert.equal(confirmStep(undealt), "save");
  assert.equal(undealt.steps.some(step => step.kind === "pretend-role" && step.role === "defiler"), true);
  while (undealt.steps[0].kind !== "dawn") undealt.steps.shift();
  assert.equal(confirmStep(undealt), "save");
  assert.equal(undealt.steps.some(step => step.kind === "smelly-reveal"), false);
});

test("events keep the day they happened on", () => {
  const state = playing();
  state.events = ["An event from before days were kept"];
  state.eventDays = undefined as unknown as (number | null)[];
  werewolves.migrate!(state);
  assert.deepEqual(state.eventDays, [null]);
  const gm = { ...host, userId: "gm", isHost: false };
  state.seats = { a: { id: "a", username: "A", order: 0, alive: true, role: "seer" }, b: { id: "b", username: "B", order: 1, alive: true, role: "werewolf" } };
  state.mayorId = "a";
  state.stepHistory = [];
  state.steps = [{ id: "town", kind: "town-name", phase: "before-first-night", day: 1, actorMode: "mayor", prompt: "Name", required: true }];
  state.day = 1;
  state.submissions = { town: { a: { name: "Krommerijn", userId: "a" } } };
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  assert.deepEqual(state.eventDays, [null, 0], "before the first night");
  state.stepHistory.push({ step: { id: "n", kind: "go-to-sleep", phase: "night", day: 1, actorMode: "gm", prompt: "" }, submissions: {}, override: null, chosen: null, names: {} });
  state.steps = [{ id: "growl", kind: "bearman-growl", phase: "day", day: 1, actorMode: "gm", prompt: "" }];
  state.seats.a.role = "bearman";
  assert.equal(werewolves.handle(state, gm, { type: "confirm_step" }, context), "save");
  const snapshot = werewolves.snapshot(state, "a", new Set()) as { events: string[]; eventDays: (number | null)[] };
  assert.equal(snapshot.events.length, snapshot.eventDays.length);
  assert.equal(snapshot.eventDays.at(-1), 1);
});

test("players can take back a chosen player, and the GM's decision leaves the pack's choices in place", () => {
  const state = playing();
  state.seats = {
    wolf: { id: "wolf", username: "Wolf", order: 0, alive: true, role: "werewolf" },
    seer: { id: "seer", username: "Seer", order: 1, alive: true, role: "seer" },
    elder: { id: "elder", username: "Elder", order: 2, alive: true, role: "elder" }
  };
  state.steps = [{ id: "attack", kind: "wolf-target", phase: "night", day: 3, actorMode: "wolves", prompt: "", required: true }];
  const wolf = { userId: "wolf", username: "Wolf", isHost: false, isAdmin: false };
  const gm = { ...host, userId: "gm", isHost: false };
  assert.equal(werewolves.handle(state, wolf, { type: "select_action", value: { targetId: "seer" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: { targetId: "elder" } }, context), "save");
  assert.equal(werewolves.handle(state, gm, { type: "gm_action", value: {} }, context), "save");
  assert.equal(state.overrides.attack, undefined);
  assert.equal(state.submissions.attack.wolf.targetId, "seer", "the pack's choice survives");
  assert.equal(werewolves.handle(state, wolf, { type: "select_action", value: {} }, context), "save");
  assert.equal(state.submissions.attack.wolf, undefined);
});

/** The village in the lobby, place by place: "a b . c" has a free house between b and c. */
function lobbyOf(places: string) {
  const state = werewolves.create();
  const plan = places.split(" ");
  state.settings.rolePool = plan.map(() => "villager" as const);
  state.settings.wolfCount = 0;
  plan.forEach((id, order) => { if (id !== ".") state.seats[id] = { id, username: id, order, alive: true }; });
  return state;
}
const placesOf = (state: ReturnType<typeof lobbyOf>) => Array.from({ length: state.settings.rolePool.length }, (_, place) =>
  Object.values(state.seats).filter(player => player.order === place).map(player => player.id).join("+") || ".").join(" ");
const person = (userId: string, isHost = false) => ({ userId, username: userId, isHost, isAdmin: false });
const everyone = { connected: new Map(["a", "b", "c", "d", "e", "f", "new", "host", "gm"].map(id => [id, id])) };

test("a player in the lobby moves to any house, and the others make room", () => {
  const cases: [before: string, who: string, place: number, after: string, why: string][] = [
    ["a b c . .", "a", 4, ". b c . a", "a free house: nobody else moves"],
    ["a b c d e", "a", 1, "b a c d e", "next door: they swap"],
    ["a b c d e f", "a", 2, "b c a d e f", "the ones in between move up"],
    ["a b c d e f", "f", 3, "a b c f d e", "and the other way"],
    ["a b c d e f", "a", 5, "f b c d e a", "the shortest way around the village"],
    ["a b . d . . . .", "d", 0, "d a b . . . . .", "up to the house that was left"],
    ["a b . c d . .", "d", 0, "d b . c . . a", "up to the first free house, around the end of the village"]
  ];
  for (const [before, who, place, after, why] of cases) {
    const state = lobbyOf(before);
    assert.equal(werewolves.handle(state, person(who), { type: "move_seat", place }, everyone), "save", why);
    assert.equal(placesOf(state), after, why);
  }
});

test("only the host and the GM move someone else, and only in the lobby", () => {
  const state = lobbyOf("a b c");
  state.gmId = "gm";
  const move = (who: ReturnType<typeof person>, message: object) => werewolves.handle(state, who, { type: "move_seat", ...message }, everyone);
  assert.equal(move(person("a"), { userId: "b", place: 2 }), "ignore");
  assert.equal(move({ ...person("d"), isAdmin: true }, { userId: "b", place: 2 }), "ignore");
  assert.equal(move(person("new"), { place: 1 }), "ignore", "without a seat there is nothing to move");
  assert.equal(placesOf(state), "a b c");
  assert.equal(move(person("host", true), { userId: "b", place: 2 }), "save");
  assert.equal(placesOf(state), "a c b");
  assert.equal(move(person("gm"), { userId: "b", place: 1 }), "save");
  assert.equal(placesOf(state), "a b c");
  assert.equal(move(person("a"), { place: 0 }), "ignore", "already there");
  for (const place of [-1, 3, 1.5, "1", undefined]) assert.equal(typeof move(person("a"), { place }), "object", String(place));
  state.phase = "playing";
  assert.equal(move(person("host", true), { userId: "b", place: 2 }), "ignore");
});

test("a newcomer takes the first free house, or the house they click", () => {
  const join = (before: string, message: object = {}) => {
    const state = lobbyOf(before);
    const outcome = werewolves.handle(state, person("new"), { type: "join", ...message }, everyone);
    return typeof outcome === "object" ? "error" : placesOf(state);
  };
  assert.equal(join("a . b ."), "a new b .");
  assert.equal(join("a . b .", { place: 3 }), "a . b new");
  assert.equal(join("a . b .", { place: 0 }), "new a b .");
  assert.equal(join("a b . c", { place: 3 }), "c a b new", "around the end of the village");
  assert.equal(join("a . b .", { place: 4 }), "error");
  assert.equal(join("a b", { place: 0 }), "error", "a full village stays full");
});

test("a smaller role pool and places from older lobbies leave everyone in a house, in the same order", () => {
  const state = lobbyOf("a . b . c");
  const setup = { type: "configure", wolfCount: 0, skipLynch: false, moonCards: false };
  const admin = { ...person("host", true), isAdmin: true };
  assert.equal(werewolves.handle(state, admin, { ...setup, rolePool: Array(6).fill("villager") }, everyone), "save");
  assert.equal(placesOf(state), "a . b . c .", "a bigger pool only adds houses");
  assert.equal(werewolves.handle(state, admin, { ...setup, rolePool: Array(4).fill("villager") }, everyone), "save");
  assert.equal(placesOf(state), "a b c .");
  state.seats.c.order = 9;
  assert.equal(werewolves.handle(state, person("new"), { type: "join" }, everyone), "save");
  assert.equal(placesOf(state), "a b c new");
});

test("the role pool can be larger than the village, which stays at 20 participants", () => {
  const state = lobbyOf("a b c");
  const admin = { ...person("host", true), isAdmin: true };
  const configure = (size: number) => werewolves.handle(state, admin, { type: "configure", wolfCount: 6, skipLynch: false, moonCards: false,
    rolePool: [...Array(10).fill("werewolf"), ...Array(size - 10).fill("villager")] }, everyone);
  const capacity = () => werewolves.snapshot(state, "a", new Set()).villageCapacity;
  assert.equal(typeof configure(101), "object");
  assert.equal(configure(100), "save");
  assert.equal(capacity(), 20);

  for (let i = 3; i < 19; i++) state.seats[`p${i}`] = { id: `p${i}`, username: `p${i}`, order: i + 1, alive: true };
  assert.equal(werewolves.handle(state, admin, { type: "set_gm", userId: "gm" }, everyone), "save");
  assert.equal(capacity(), 19, "the GM takes one of the places in the lobby");
  assert.deepEqual(Object.values(state.seats).map(player => player.order).sort((a, b) => a - b), Array.from({ length: 19 }, (_, i) => i), "nobody stands at the house that is gone");
  assert.equal(typeof werewolves.handle(state, person("new"), { type: "join" }, everyone), "object");
  assert.deepEqual(werewolves.openSpots!(state, "new"), []);

  assert.equal(werewolves.handle(state, person("gm"), { type: "start" }, everyone), "save");
  const roles = Object.values(state.seats).map(player => player.role);
  assert.equal(roles.length, 19);
  assert.equal(roles.filter(role => role === "werewolf").length, 6, "exactly the number of werewolves that was set");
  assert.equal(roles.filter(role => role === "villager").length, 13);
});

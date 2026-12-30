// Plays Kin games with random legal moves and writes them down, so that two versions of the server can replay exactly the same games.
// Usage: record.ts <src folder> <output file> <number of players> <number of actions> <seed>
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const [source, output, playerCount, actionCount, seedText] = process.argv.slice(2);
const load = (file: string) => import(pathToFileURL(`${source}/games/kin/${file}.ts`).href);
const { createState, dispatch } = await load("engine");
const { kinBotMove } = await load("bots");
const { kin } = await load("index");
const { tacticsBoard, subterfugeBoard } = await load("tactics");
const { lawBoard } = await load("laws");

// The bots use Math.random during the setup; with a fixed seed every run records the same games.
let seed = Number(seedText);
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Math.random = random;
const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];

type Move = Record<string, any>;
const players = Array.from({ length: Number(playerCount) }, (_, index) => `player-${index + 1}`);
const state = createState(Number(seedText));
const act = (id: string, move: Move) => dispatch(state, { ...move, type: move.type, actor: { id, username: id, isHost: id === players[0] } });
const must = (id: string, move: Move) => { const error = act(id, move); if (error) throw new Error(`${move.type}: ${error}`); };
for (const id of players) must(id, { type: "join" });
must(players[0], { type: "start" });
for (let guard = 0; guard < 5000 && !state.play; guard++) {
  const id = players.find(player => kinBotMove(state, player));
  if (!id) { must(state.chapter?.leader ?? players[0], { type: "beginChapter" }); continue; }
  const move = kinBotMove(state, id);
  must(id, move);
}
state.gameId = "kin-speed-test";
// These decks are shuffled when something first looks at them. Doing it here keeps the random numbers the same in every replay.
tacticsBoard(state);
subterfugeBoard(state);
lawBoard(state);
// Enough resources to fill the board quickly, like a game that has been going on for a while.
for (const id of players) state.players[id].resources = { ...state.players[id].resources, gold: 40, lumber: 40, stone: 40, food: 40, gear: 25, mana: 15, relic: 2 };
const start = JSON.stringify(state);

const BASIC = ["gold", "lumber", "stone", "food"];
const resources = (count: number) => { const result: Record<string, number> = {}; for (let index = 0; index < count; index++) { const name = pick(BASIC); result[name] = (result[name] ?? 0) + 1; } return result; };

// Who has to act now, and random things they could try. Whatever the rules refuse is skipped.
function tries(): [string, Move][] {
  const play = state.play;
  if (state.chapter?.pending) return [[state.chapter.pending.player, { type: "chooseChapter", chapter: pick(state.chapter.pending.choices) }]];
  const reaction = play.reactions?.[0];
  if (reaction) return Array.from({ length: 5 }, () => [reaction.owner, { type: "reactionRespond", choices: Array.from({ length: reaction.min + Math.floor(random() * (reaction.max - reaction.min + 1)) }, () => pick(reaction.options as { id: string }[]).id) }]);
  if (play.consent) return [[play.consent.owner, { type: "consentRespond", accept: random() < 0.5 }]];
  if (play.barter) return [[play.barter.to, { type: "barterRespond", accept: random() < 0.8 }]];
  const id = play.turn as string;
  const view = kin.snapshot(state, id, new Set(players)) as any;
  const world = view.world;
  if (play.battle) {
    const battle = (kin.snapshot(state, play.battle.defender, new Set(players)) as any).world.play.battle;
    const general = pick([null, ...battle.generals]) as any;
    return [[play.battle.defender, { type: "battleRespond", general: general?.id ?? null, dice: { strategic: (general?.power ?? 0) + battle.base.army + battle.base.garrison } }],
      [play.battle.defender, { type: "battleRespond", general: null, dice: { strategic: battle.base.army + battle.base.garrison } }]];
  }
  if (play.quantum) return [[play.quantum.player, { type: "quantum", cards: play.quantum.options.slice(0, play.quantum.pick) }]];
  if (play.council) return [[id, { type: "vote", law: pick(play.council.laws) }]];
  if (play.auction) return [[id, random() < 0.5 ? { type: "bid", amount: play.auction.bid + 1 } : { type: "fold" }], [id, { type: "fold" }]];
  if (play.schemer) return [[play.schemer.player, { type: "schemerRespond", last: random() < 0.5 }]];
  if (play.move) return [
    ...world.play.move.targets.length ? [[id, { type: "moveStep", tile: (pick(world.play.move.targets) as any).tile }] as [string, Move]] : [],
    [id, { type: "moveStop" }]
  ];
  const result: [string, Move][] = [];
  const add = (move: Move) => result.push([id, move]);
  if (play.phase === "event") for (const def of world.play.events) add({ type: "activateEvent", def });
  const options = world.play.options;
  if (options) {
    const pay = () => { const card = pick([...options.sources, { kind: "item", id: "none" }]) as any; return { kind: card.kind, card: card.id }; };
    const all = options.sources.map((card: any) => ({ kind: card.kind, id: card.id }));
    const others = players.filter(other => other !== id);
    for (let round = 0; round < 4; round++) {
      const one = (list: any[] | undefined, make: (entry: any) => Move) => { if (list?.length) add({ ...pay(), ...make(pick(list)) }); };
      one(options.build, option => {
        const place = pick(option.places) as any;
        const source = (pick(options.sources) ?? { kind: "item", id: "none", power: 0 }) as any;
        let power = source.power;
        const extra = [];
        for (const card of options.sources) if (power < place.power && card !== source) { extra.push({ kind: card.kind, id: card.id }); power += card.power; }
        return { type: "build", kind: source.kind, card: source.id, extra, def: option.def, place, basic: resources(option.cost.basic), dedication: "gold", resource: "gold" };
      });
      one(options.build?.filter((option: any) => ["village", "worksite", "barracks", "city", "wall"].includes(option.def)), option => ({ type: "build", extra: all.slice(0, 1), def: option.def, place: pick(option.places), basic: resources(option.cost.basic), dedication: "food" }));
      one(options.deploy, building => ({ type: "deploy", building }));
      one(options.reclaim, option => ({ type: "reclaim", building: option.building, basic: resources(3) }));
      one(options.research, option => ({ type: "research", tech: option.item }));
      if (round === 0 && random() < 0.3) one(options.publicize, option => ({ type: "publicize", tech: option.item }));
      one(options.armies, army => ({ type: "activateMove", army }));
      if (options.barter) one(others, to => {
        const type = pick(["trade", "access", "peace"]);
        return { type: "barter", to, give: { resources: { [pick(BASIC)]: 1 } }, take: { resources: { [pick(BASIC)]: 1 } }, ...(random() < 0.6 ? { mint: [{ def: `${type}-treaty`, giver: "from", ...(type === "peace" ? { duration: 3 } : {}) }] } : {}) };
      });
      one(options.recruit, army => ({ type: "recruit", army }));
      one(options.harvest, army => ({ type: "harvest", army }));
      one(options.explore, army => ({ type: "explore", army, choice: "treasure" }));
      one(options.embark, option => ({ type: "embark", army: option.army, tile: pick(option.tiles) }));
      if (random() < 0.4) one(options.battle, option => {
        const source = pick([...options.battleSources, { kind: "item", id: "none", power: 0 }]) as any;
        return { type: "battle", kind: source.kind, card: source.id, army: option.army, tile: pick(option.targets), dice: { strategic: source.power + state.armies.find((army: any) => army.id === option.army).strength } };
      });
    }
  }
  for (const option of world.play.tacticOptions) if (option.playable) add({ type: "playTactic", card: option.card, target: option.targets ? (pick(option.targets) as any).id : undefined });
  const order = result.map(entry => [random(), entry] as const).sort((a, b) => a[0] - b[0]).map(([, entry]) => entry);
  return [...order, [id, { type: "pass" }]];
}

const actions: { id: string; move: Move }[] = [];
const played: Record<string, number> = {};
while (actions.length < Number(actionCount) && !state.result) {
  // Looking at the game can shuffle a deck as well, so it has to happen after every action, like in a real lobby.
  kin.snapshot(state, state.play.turn, new Set(players));
  let done = false;
  // The browser also tells the others what a player is choosing; every message like that is an update for everybody.
  const play = state.play;
  const choosing = { type: "selectionStep", step: "dialog", round: state.round, phase: play?.phase };
  if (play && !play.selectionStep && !play.move && !play.barter && !play.battle && !act(play.turn, choosing)) actions.push({ id: play.turn, move: choosing });
  for (const [id, move] of tries()) {
    if (act(id, move)) continue;
    actions.push({ id, move });
    played[move.type] = (played[move.type] ?? 0) + 1;
    done = true;
    break;
  }
  if (!done) throw new Error(`Stuck in the ${state.play.phase} phase: ${JSON.stringify(Object.keys(state.play).filter(key => state.play[key]))}`);
}
writeFileSync(output, JSON.stringify({ players, start, actions, end: JSON.stringify({ ...state }) }));
console.log(JSON.stringify({ players: players.length, round: state.round, actions: actions.length, buildings: state.buildings.length, armies: state.armies.length, played }));

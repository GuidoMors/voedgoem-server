import { buildingById } from "./buildings.data";
import { cardById } from "./cards.data";
import { characterById } from "./draft";
import { KINS } from "./kins";
import { lawById } from "./laws";
import { SUBTERFUGE_CARDS, TACTICS_CARDS } from "./tactics.data";
import type { Action, BarterGoods, BarterTreaty, HistoryEntry, KinState } from "./types";
import { tileCol, tileRow } from "./world";

// The history players read: one or more plain sentences per action, written while the action is applied.
//
// - A player is written as {id} in the text, so that a loaded game shows the person who took over the seat.
// - `player` starts the sentence: { player: "p1", text: "passed." } reads "Anna passed."
// - `secret` is only shown to `player`. The text itself must never give a secret away.

const who = (id: string | null | undefined) => id ? `{${id}}` : "nobody";
export const tileName = (tile: unknown) => typeof tile !== "number" ? "the board" : tile < 0 ? "the Ark" : `row ${tileRow(tile) + 1}, column ${tileCol(tile) + 1}`;
const cardName = (id: unknown) => [...TACTICS_CARDS, ...SUBTERFUGE_CARDS].find(card => card.id === id)?.name ?? cardById(String(id))?.name ?? String(id);
const characterName = (id: unknown) => characterById(String(id))?.name ?? String(id);
const buildingName = (def: unknown) => buildingById(String(def))?.name ?? String(def);
const lawName = (id: unknown) => lawById(String(id))?.name ?? String(id);
const chapterName = (id: string) => id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");
const list = (parts: string[]) => parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
const an = (word: string) => `${/^[aeiou]/i.test(word) ? "an" : "a"} ${word}`;

// The oldest lines go when a game gets longer than this, so that it always fits in the storage of a lobby and in a save file.
export const MAX_HISTORY = 5000;

interface Line { text: string; secret?: string }

// Several effects can be announced during one action; `play.notice` only keeps the last one.
let announced: string[] = [];
export const hear = (text: string) => { announced.push(text); };

function describe(state: KinState, action: Action): string | Line | null {
  const army = (id: unknown = action.army) => state.armies.find(entry => entry.id === id);
  const armyText = (id: unknown = action.army) => {
    const found = army(id);
    return found ? `${found.owner === action.actor.id ? "an army" : `an army of ${who(found.owner)}`} of strength ${found.strength} on ${tileName(found.tile)}` : "an army";
  };
  const building = (id: unknown = action.building) => state.buildings.find(entry => entry.id === id);
  const buildingText = (id: unknown = action.building) => {
    const found = building(id);
    return found ? `${an(buildingName(found.def))}${found.owner && found.owner !== action.actor.id ? ` of ${who(found.owner)}` : ""} on ${tileName(found.tile)}` : "a building";
  };
  const item = (id: unknown) => state.items.find(entry => entry.id === id);
  const source = (kind: unknown = action.kind, id: unknown = action.card) => kind === "character" ? characterName(id) : cardName(item(id)?.def ?? id);
  const goods = (side: BarterGoods) => [
    ...Object.entries(side.resources).filter(([, amount]) => amount > 0).map(([resource, amount]) => `${amount} ${resource}`),
    ...side.characters.map(characterName),
    ...side.treaties.map(id => cardName(item(id)?.def ?? id))
  ];

  switch (action.type) {
    case "start": return "started the game.";
    case "placeTile": case "placeLastTile": return `placed ${an(String(action.terrain))} tile on ${tileName(action.tile)}.`;
    case "riverStart": return `started river ${state.world!.riversDone + 1}.`;
    case "pickKin": return `chose ${KINS.find(kin => kin.id === action.kin)?.name ?? action.kin}.`;
    case "pickCharacter": return `claimed ${characterName(action.character)}.`;
    case "beginChapter": return "started the chapter.";
    case "chooseChapter": return `chose ${chapterName(String(action.chapter))} as the next chapter.`;
    case "placeExplorationRuins": return `placed ruins on ${tileName(action.tile)}.`;
    case "placeNeutralVillage": return `placed a neutral village on ${tileName(action.tile)}.`;
    case "tapRelics": return `tapped ${action.amount} relic${action.amount === 1 ? "" : "s"} for ${action.amount} ${action.resource}.`;
    case "forcePass": return action.enabled === false ? "stops passing." : "passes for the rest of the phase.";
    case "pass": return "passed.";
    case "activateMove": return `started a Move with ${armyText()}, using ${source()}.`;
    case "build": return `built ${an(buildingName(action.def))} on ${tileName((action.place as { tile?: number } | undefined)?.tile)}, using ${source()}.`;
    case "deploy": return `deployed an army on ${tileName(building()?.tile)}, using ${source()}.`;
    case "demolish": return `demolished ${buildingText()}.`;
    case "recruit": return `recruited for ${armyText()}, using ${source()}.`;
    case "reinforce": return `reinforced ${armyText(action.first)} with ${armyText(action.second)}.`;
    case "harvest": return `harvested with ${armyText()}, using ${source()}.`;
    case "embark": return `embarked ${armyText()} to ${tileName(action.tile)}.`;
    case "explore": return `explored the ruins${action.army === "ark" ? " next to the Ark" : ` on ${tileName(army()?.tile)}`}.`;
    case "reclaim": return `reclaimed the blocks on ${tileName(building()?.tile)}.`;
    case "nomads": return `moved the village on ${tileName(building(action.village)?.tile)} to ${tileName(action.tile)} with Nomads.`;
    case "driftingCitadel": return `moved the Ark to ${tileName(action.tile)}.`;
    case "craftdwarves": return `used Craftdwarves with ${source()}.`;
    case "unify": return `unified ${buildingText()}.`;
    case "surpress": return `used Suppress for ${armyText()}.`;
    case "research": return `researched ${cardName(item(action.tech)?.def ?? action.tech)}, using ${source()}.`;
    case "publicize": return `publicized ${cardName(item(action.tech)?.def ?? action.tech)}, using ${source()}.`;
    case "battle": {
      const defender = state.armies.find(entry => entry.tile === action.tile && entry.owner !== action.actor.id)?.owner
        ?? state.buildings.find(entry => entry.tile === action.tile && entry.owner && entry.owner !== action.actor.id)?.owner;
      return `attacked ${defender ? `${who(defender)} on ` : ""}${tileName(action.tile)} with ${armyText()}, led by ${source()}.`;
    }
    case "battleRespond": return typeof action.general === "string" ? `defended with ${characterById(action.general)?.name ?? cardName(item(action.general)?.def ?? action.general)}.` : "defended without a general.";
    case "reactionRespond": {
      const reaction = state.play!.reactions![0];
      // Only an announcement tells that Retaliation was played: keeping it stays a secret.
      if (reaction.kind === "retaliate") return null;
      const chosen = Array.isArray(action.choices) ? action.choices : [];
      const labels = reaction.options.filter(option => chosen.includes(option.id))
        .map(option => reaction.kind === "oxylium" ? `${chosen.filter(id => id === option.id).length} ${option.id}` : option.label);
      return labels.length ? `answered ${reaction.title}: ${list(labels)}.` : `declined ${reaction.title}.`;
    }
    case "consentRespond": return action.accept === true ? "agreed to the request." : "refused the request.";
    case "ability": {
      const target = action.army ? ` on ${armyText()}` : action.building ? ` on ${buildingText()}` : typeof action.tile === "number" ? ` on ${tileName(action.tile)}` : "";
      return `used the ability of ${characterName(action.character)}${target}.`;
    }
    case "activateEvent": {
      const used = `activated ${cardName(action.def)}`;
      if (action.def === "calculators") return { text: `${used} and made a secret prediction.`, secret: `The prediction: ${who(String(action.target))} uses ${cardName(action.action)} with ${characterName(action.character)}.` };
      if (action.def === "chosen-thrall") return { text: `${used} and chose a character in secret.`, secret: `The Chosen Thrall is ${characterName(action.character)}.` };
      if (action.def === "whispered-gifts") return { text: `${used}.`, secret: `The card for ${who(String(action.to))} was ${cardName(action.card)}.` };
      return `${used}.`;
    }
    case "schemerRespond": return action.last === true ? "chose to act last with Cautious Schemer." : "did not use Cautious Schemer.";
    case "vote": return `voted for ${lawName(action.law)}${action.grand === true ? " with Grand Works" : ""}.`;
    case "royalEnact": return `chose ${lawName(action.law)} for the ${action.track} track.`;
    case "ironGrip": return `used Iron Grip to put ${lawName(action.law)} on the ${action.track} track.`;
    case "rebel": return "used Rebel and ended their Vassal Treaty with the King.";
    case "revoke": return `revoked ${lawName(action.law ?? state.laws?.enacted)}.`;
    case "quantum": {
      const cards = Array.isArray(action.cards) ? action.cards : [];
      return state.play!.quantum!.kind === "laws" ? `chose the laws of the council: ${list(cards.map(lawName))}.`
        : { text: "chose a subterfuge card with Quantum Collapse.", secret: `The card was ${list(cards.map(cardName))}.` };
    }
    case "bid": return `bid ${action.amount} gold.`;
    case "fold": return "dropped out of the auction.";
    case "donate": return `donated ${action.gold} gold.`;
    case "oppose": return "used Oppose.";
    case "overthrow": return "used Overthrow.";
    case "opposeRespond": return action.accept === true ? "allowed the change of party." : "refused the change of party.";
    case "barterRespond": return action.accept === true ? "accepted the barter." : "declined the barter.";
    case "barter": {
      const give = action.give as BarterGoods | undefined, take = action.take as BarterGoods | undefined;
      const full = (side: BarterGoods | undefined): BarterGoods => ({ resources: side?.resources ?? {}, characters: side?.characters ?? [], treaties: side?.treaties ?? [] });
      const mint = Array.isArray(action.mint) ? action.mint as BarterTreaty[] : [];
      const offered = [...goods(full(give)), ...mint.filter(entry => entry.giver === "from").map(entry => `a new ${cardName(entry.def)}`)];
      const asked = [...goods(full(take)), ...mint.filter(entry => entry.giver === "to").map(entry => `a new ${cardName(entry.def)}`)];
      return `offered ${who(String(action.to))} a barter: ${list(offered) || "nothing"} for ${list(asked) || "nothing"}.`;
    }
    case "dissolve": return `dissolved ${an(cardName(item(action.treaty)?.def ?? "treaty"))}${item(action.treaty)?.giver ? ` of ${who(item(action.treaty)!.giver)}` : ""}.`;
    case "verdict": return `judged that a promise was ${action.broken === true ? "broken" : "kept"}.`;
    case "giveResource": return `took 100 ${action.resource} (testing).`;
    case "giveActivation": return `took ${an(cardName(action.card))} card (testing).`;
    // Told by an announcement (playTactic, flee, ruthless) or by what changed (moveStep, moveStop, setupPlace).
    default: return null;
  }
}

// A name in an announcement becomes a reference to the player.
function withPlayers(state: KinState, text: string): string {
  const players = Object.values(state.players).sort((a, b) => b.username.length - a.username.length);
  for (const { id, username } of players) {
    const escaped = username.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(new RegExp(`(?<![\\w{])${escaped}(?![\\w}])`, "g"), `{${id}}`);
  }
  return text;
}

// Call this before the action is applied, and the returned function afterwards: together they write the history of the action.
export function recordAction(state: KinState, action: Action): () => void {
  announced = [];
  const actor = action.actor.id;
  const line = describe(state, action);
  const round = state.round;
  const phase = state.play?.phase ?? "setup";
  const buildings = new Set(state.buildings.map(building => building.id));
  const items = new Set(state.items.map(item => item.id));
  const move = state.play?.move;
  const battle = state.play?.battle;
  const fighting = !!battle?.round;
  const report = state.play?.report?.id;
  const { found, councilResult, auctionResult } = state.play ?? {};
  const chapters = state.chapter?.history.length ?? 0;
  const result = state.result;

  return () => {
    if (state.phase === "lobby") return;
    const history = state.history ??= [];
    const add = (text: string, player?: string | null, secret?: string) => {
      const entry: HistoryEntry = { id: (history[history.length - 1]?.id ?? 0) + 1, round, phase, text };
      if (player) entry.player = player;
      if (secret) entry.secret = secret;
      history.push(entry);
      if (history.length > MAX_HISTORY) history.shift();
    };
    if (typeof line === "string") add(line, actor);
    else if (line) add(line.text, actor, line.secret);

    if (action.type === "setupPlace") {
      for (const building of state.buildings) if (!buildings.has(building.id) && building.owner === actor) add(`placed ${an(buildingName(building.def))} on ${tileName(building.tile)}.`, actor);
    }
    if (move && !state.play?.move) {
      const army = state.armies.find(entry => entry.id === move.army);
      if (army) add(`ended the Move on ${tileName(army.tile)}.`, move.player);
    }
    for (const text of announced) add(withPlayers(state, text));
    announced = [];
    const play = state.play;
    if (play?.found && play.found !== found) add(`found ${play.found.result === "warp" ? "a warp" : `a ${play.found.result} block`} on ${tileName(play.found.tile)}${play.found.roll ? ` (rolled ${play.found.roll})` : ""}.`, play.found.player);
    if (play?.report && !play.battle && (fighting || play.report.id !== report)) {
      const { attacker, defender, destroyed, hostages, disbanded } = play.report;
      const losses = [
        disbanded.length > 0 && `${disbanded.length} ${disbanded.length === 1 ? "army was" : "armies were"} disbanded`,
        destroyed && "a building was destroyed",
        hostages.length > 0 && `${list(hostages.map(characterName))} ${hostages.length === 1 ? "was" : "were"} taken hostage`
      ].filter((text): text is string => !!text);
      add(`The battle on ${tileName(play.report.tile)}: ${who(attacker.player)} took ${attacker.unblocked} damage and ${who(defender.player)} took ${defender.unblocked}${losses.length ? `; ${list(losses)}` : ""}.`);
    }
    if (play?.councilResult && play.councilResult !== councilResult) add(play.councilResult.enacted ? `The council enacted ${lawName(play.councilResult.enacted)}.` : "The council enacted no law.");
    if (play?.auctionResult && play.auctionResult !== auctionResult) {
      const { winner, bid } = play.auctionResult;
      add(winner ? `won the auction for ${bid} gold.` : "Nobody won the auction.", winner);
    }
    for (const item of state.items) {
      if (!items.has(item.id) && item.owner && cardById(item.def)?.kind === "ban") add(`received ${an(cardName(item.def))}.`, item.owner);
    }
    for (const won of (state.chapter?.history ?? []).slice(chapters)) add(`won the ${chapterName(won.chapter)} chapter.`, won.winner);
    if (state.result && state.result !== result) add("won the game.", state.result.winner);
  };
}

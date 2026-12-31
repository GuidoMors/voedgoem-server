import type { BuildingKind } from "./buildings.data";
import type { Rng } from "./rng";
import type { Terrain, WorldState } from "./world";

export const MAX_PLAYERS = 10;
export const MIN_PLAYERS = 1;
export const MAX_USERS = 20;
export const STATE_VERSION = 1;

// "simplified" is a short game in New Dawn without characters: everybody has activation cards instead.
export type GameMode = "simplified" | "short" | "long" | "campaign";
export const GAME_MODES: readonly GameMode[] = ["simplified", "short", "long", "campaign"];

// "lobby" -> "draft" (world setup, Kin and character picks, starting setup) -> "playing" -> "results".
export type KinPhase = "lobby" | "draft" | "playing" | "results";

export interface KinOptions {
  mode: GameMode;
  // The chapter of a short game, and the player who leads it. New Dawn has no leader.
  chapter: string;
  leader: string | null;
  // When on, the host gets cheat tools in later milestones.
  testing: boolean;
}

export interface KinPlayer {
  id: string;
  username: string;
  connected: boolean;
  // Basic and special resources by name, e.g. { gold: 3, mana: 1 }.
  resources: Record<string, number>;
  relicsTapped?: number;
}

// Where a card currently is, e.g. "deck:event", "court:<playerId>", "discard:event".
export type Zone = string;

export interface Card {
  id: string;
  // Key into the (later) card definitions.
  def: string;
  zone: Zone;
  owner: string | null;
  tapped: boolean;
  // A hostage: the court of the player holding it is `owner`; this is the player it belongs to. It is locked.
  hostageOf?: string;
}

// Why a player has a ban: they attacked the player, refused their River Toll, or broke a promise to them.
export interface BanReason {
  kind: "attack" | "toll" | "promise";
  player: string;
  promise?: string;
}

// A promise not to use an action card, or only not in a way that includes "player:<id>", "card:<id>" or "resource:<name>".
export interface PromisedAction {
  action: string;
  includes?: string;
}

export interface Item {
  id: string;
  // Key into CARDS (cards.data.ts).
  def: string;
  // "court:<playerId>", "board:building", "board:phase" (action and event cards), "board:research" or "board:public".
  zone: Zone;
  owner: string | null;
  tapped: boolean;
  // Treaties: the player that gave it away. The owner is the receiver.
  giver?: string;
  // Peace and Promise Treaties: rounds left. A Promise Treaty at 0 waits for the last verdict of its arbiter.
  duration?: number;
  // Promise Treaty: the promise in plain text, and the player that judges it or the action that breaks it.
  promise?: string;
  arbiter?: string;
  avoid?: PromisedAction;
  // Bans only; missing on bans from before this was kept.
  reason?: BanReason;
}

export interface Building {
  id: string;
  // Key into BUILDINGS (buildings.data.ts).
  def: string;
  // Player id; roads belong to nobody.
  owner: string | null;
  kind: BuildingKind;
  // Tile the building is on; -1 is the Ark board.
  tile: number;
  // Slice and edge buildings: the side of the tile (see sideCorners in world.ts).
  side?: number;
  // Cross buildings: the other tile it reaches.
  to?: number;
  // Underwater Cult (Deep Ones): the resource a village or city is dedicated to.
  dedication?: string;
}

export interface Army {
  id: string;
  owner: string;
  tile: number;
  strength: number;
  // Exhausted armies cannot Move, Reinforce, Harvest or Battle. Overexhausted ones become exhausted at the next Seasons Change.
  status?: "exhausted" | "overexhausted";
  // Embarked armies can move over oceans.
  embarked?: boolean;
}

export interface Tile {
  col: number;
  row: number;
  terrain: Terrain;
  tapped: boolean;
}

export type Action = { type: string; actor: { id: string; username: string; isHost: boolean } } & Record<string, unknown>;

// One sentence of the history players can read (see history.ts).
export interface HistoryEntry {
  id: number;
  round: number;
  phase: string;
  // Starts the sentence with this player; without it the text is a whole sentence. Players in the text are written as {id}.
  player?: string;
  text: string;
  // Only shown to `player`.
  secret?: string;
}

export type PlayPhase = "event" | "discovery" | "expansion" | "control";

// What is tapped to pay for an action: a character, an activation card, or the Graphiscope tactics card (discarded when used).
export type SourceKind = "character" | "item" | "tactic";

// A Move in progress: the card that was tapped for it and the army being moved. Speed is counted in halves, so 2 is one full speed.
export interface MoveState {
  player: string;
  army: string;
  source: { kind: SourceKind; id: string };
  speed: number;
  moved: boolean;
}

// What one side puts into a Barter: resources, characters from its court and treaties it holds.
export interface BarterGoods {
  resources: Record<string, number>;
  characters: string[];
  treaties: string[];
  // Tradegoods (Seven Streams Syndicate): the basic resource the tradegoods in this offer turn into for the receiver.
  tradegoodAs?: string;
}

// A new treaty made by its giver for this Barter. The other side of the Barter receives it.
export interface BarterTreaty {
  def: string;
  giver: "from" | "to";
  duration?: number;
  promise?: string;
  arbiter?: string;
  avoid?: PromisedAction;
}

// An offer waiting for the other player to accept or decline. `give` comes from the offering player, `take` from the other.
export interface BarterOffer {
  from: string;
  to: string;
  source: { kind: SourceKind; id: string };
  give: BarterGoods;
  take: BarterGoods;
  mint: BarterTreaty[];
  // The subterfuge card the offering player secretly plays if the offer is accepted. Only they may see it.
  subterfuge?: string;
}

// A subterfuge card that was played in an accepted Barter, by `by` against `other`.
export interface BarterPlay {
  by: string;
  other: string;
  card: string;
}

// A Promise Treaty the arbiter still has to judge after the Lapsed Treaties event.
export interface Verdict {
  treaty: string;
  arbiter: string;
}

// A Battle waiting for the defender: the attacker has tapped their general and chosen their dice, the defender answers.
export type DiceKind = "strategic" | "aggressive" | "ambush" | "defensive";
export type DiceChoice = Partial<Record<DiceKind, number>>;

export interface BattleState {
  attacker: string;
  defender: string;
  army: string;
  tile: number;
  // The attacker's general: a character or activation card.
  source: { kind: SourceKind; id: string };
  generalPower: number;
  // Strength added to the general's pool by Barendam's Smite.
  smite?: number;
  // Liangzhuge's prediction of the hits the defender rolls (already paid).
  predict?: number;
  dice: DiceChoice;
  // Set once the defender answered and the dice are rolled; the rest of the battle runs step by step with reactions in between.
  round?: BattleRound;
}

// The battle after the roll. `dice`: before Resolve Dice (Dorhor, Iherat); `ambush`: damage dealt, before Ambush (Bulu, Relic Seekers);
// `after`: the hostages are taken, the battle has fully resolved (Taahira, Dolomor Darkeye).
export interface BattleRound {
  stage: "dice" | "ambush" | "after";
  report: BattleReport;
  defenderGeneral: { id: string; power: number } | null;
  attackerPower: number;
  garrison: number;
  // Liangzhuge's predictions of the hits the opposing side rolls, already paid.
  predicted: { attacker?: number; defender?: number };
  attackerTileBuilt?: boolean;
  defenderTileBuilt?: boolean;
  defendersBefore?: number;
  // Relic Seekers: the attacker chose to steal a relic instead of taking a general hostage.
  steal?: boolean;
}

// A decision a player has to take (or may decline) in the middle of an action. The reactions are a queue in `play.reactions`: the first
// one is active and blocks every other action until its owner answers with `reactionRespond` and between `min` and `max` of the option ids.
export interface ReactionState {
  kind: "dorhor" | "iherat" | "bulu" | "steal" | "taahira" | "dolomor" | "dolomor-army" | "river-toll" | "river-toll-pay" | "retaliation" | "retaliate" | "oxylium" | "vassal-hostage";
  owner: string;
  title: string;
  text: string;
  options: { id: string; label: string }[];
  min: number;
  max: number;
  data?: Record<string, string | number>;
}

// What happened in the last Battle, so everybody can see the dice and the damage.
export interface BattleSide {
  player: string;
  general: string | null;
  pool: { general: number; army: number; garrison: number };
  dice: { kind: DiceKind; face: number }[];
  hits: number;
  blocks: number;
  selfHits: number;
  ambush: number;
  // Hits that got through: the hits of the other side plus own self hits, minus the blocks of this side.
  unblocked: number;
}

export interface BattleReport {
  id: number;
  attacker: BattleSide;
  defender: BattleSide;
  tile: number;
  immediate: boolean;
  disbanded: string[];
  weakened: string[];
  destroyed: string | null;
  hostages: string[];
  // For the animations: the army that attacked, and the players who used Smite.
  army?: string;
  smite?: string[];
}

// The round loop: which phase it is, whose turn, how many players passed in a row, and a Move in progress.
export interface PlayState {
  donation?: { activator: string; order: string[]; donations: Record<string, number> } | null;
  schemer?: { player: string; activator: string; event: string; card?: string } | null;
  eventLast?: string;
  oppose?: { player: string; leader: string } | null;
  selectionStep?: string;
  phase: PlayPhase;
  turn: string;
  passes: number;
  forcePass?: string[];
  move: MoveState | null;
  barter: BarterOffer | null;
  verdicts: Verdict[];
  battle?: BattleState | null;
  reactions?: ReactionState[];
  // The subterfuge cards of an accepted Barter that still have to take effect; the turn ends after the last one.
  barterPlays?: BarterPlay[];
  // The action is over, but the turn only ends once a Lord chose the hostage for a broken Vassal Treaty.
  endsTurn?: boolean;
  report?: BattleReport | null;
  found?: Found | null;
  council?: CouncilState | null;
  // The outcome of the last Council event.
  councilResult?: CouncilResult | null;
  // The Tactician auction in progress, the last auction's outcome, and the last tactics or subterfuge card that was played.
  auction?: AuctionState | null;
  auctionResult?: AuctionResult | null;
  notice?: { id: number; text: string } | null;
  // Quantum Collapse: the Ethereal is choosing which cards to draw. Only the chooser sees the options.
  quantum?: QuantumState | null;
  // Coppygen: the owner of a village or city is asked for permission.
  consent?: ConsentState | null;
}

// What the game tells everybody: the outcome of a Battle, Explore, Council or auction, or an announcement. Each player closes it for themselves.
export type ResultMessage = { id: number } & ResultContent;
export type ResultContent =
  | { kind: "report"; report: BattleReport }
  | { kind: "found"; found: Found }
  | { kind: "council"; council: CouncilResult }
  | { kind: "auction"; auction: AuctionResult }
  // `card`: the tactics or subterfuge card that was played, so that the page can show it.
  | { kind: "notice"; text: string; card?: PlayedCard };
export interface PlayedCard { id: string; by: string; against?: string }

export interface ConsentState {
  player: string;
  owner: string;
  building: string;
  // Counterfuge (Rohdrimbral): the secret tactics card that was drawn; the owner may discard it and draw again.
  counterfuge?: string;
  // Qumono, Merciful Plea: `player` is the defender and `owner` the attacker, who pays 2 gold or cancels. The defender's pending answer to the battle.
  plea?: Record<string, unknown>;
}

// Calculators: a secret prediction by the Archive Ark that `target` takes `action` (an action card) with `character` this round.
export interface Prediction {
  player: string;
  target: string;
  action: string;
  character: string;
  round: number;
}

export interface QuantumState {
  player: string;
  kind: "subterfuge" | "laws";
  options: string[];
  pick: number;
  activator: string;
}

// A Tactician auction: the card drawn, the bidders in bidding order, those still in, and the highest bid so far.
export interface AuctionState {
  activator: string;
  card: string;
  order: string[];
  active: string[];
  bid: number;
  leader: string | null;
}

export interface AuctionResult {
  id: number;
  card: string;
  winner: string | null;
  bid: number;
}

// The tactics deck: tactics cards and secret tactics cards. Tactics cards held by players lie open in their court.
export interface TacticsBoard {
  deck: string[];
  discard: string[];
  hands: Record<string, string[]>;
  // Which science has already shuffled its cards into the deck.
  shuffled: { tactics: boolean; secret: boolean };
  // Players whose Explore this round picks the outcome (Great Archeologist).
  archeologists: string[];
}

// The subterfuge deck; the cards in the hands are hidden from the other players.
export interface SubterfugeBoard {
  deck: string[];
  discard: string[];
  hands: Record<string, string[]>;
}

// A Council in progress: the three laws drawn and the votes so far. The voters vote one by one in natural order.
export interface CouncilState {
  king?: string;
  activator: string;
  laws: string[];
  voters: string[];
  votes: Record<string, string>;
  // Voters who paid influence for Yamanano's Grand Works (+3 votes).
  grand?: string[];
}

export interface CouncilResult {
  track?: "rebel" | "kingdom";
  id: number;
  laws: string[];
  tally: Record<string, number>;
  enacted: string | null;
  // Who voted for what, in the order of voting, with the number of votes.
  votes?: { voter: string; law: string; count: number }[];
}

// A block lying on a tile: ruins that can be explored, and the treasure and relic blocks they turn into.
export type BlockKind = "ruins" | "treasure" | "relic";

export interface Block {
  tile: number;
  kind: BlockKind;
}

// The last Explore: the d6 roll and what the ruins turned out to be.
export interface Found {
  id: number;
  player: string;
  tile: number;
  roll: number;
  result: "warp" | "treasure" | "relic";
}

export interface ChapterState {
  current: string;
  // The winner of the previous chapter, or the chosen leader of a short game; the New Dawn of a new game has no leader.
  leader: string | null;
  history: { chapter: string; winner: string; round: number }[];
  // Campaign points per player.
  points: Record<string, number>;
  pending?: { player: string; choices: string[] } | null;
  collapse?: string | null;
  retiredKins?: string[];
  starting?: boolean;
}

export interface CommonwealthState {
  members: string[];
  leader: string;
  oppositionLeader: string | null;
  step: number;
  value: number;
  regularLaws: { deck: string[]; discard: string[]; enacted: string | null };
}

export interface KingdomState {
  king: string;
  rebel: string[];
  kingdom: string[];
}

export interface ExplorationState {
  placed: number;
  target: number;
  placing: boolean;
}

export interface EmpireState {
  emperor: string;
  // Who places each neutral village, and how many are placed.
  queue: string[];
  placed: number;
  placing: boolean;
}

export interface GameResult {
  winner: string;
  reason: string;
  mode: GameMode;
  chapter: string;
  round: number;
  // For each of the six comparison areas, who held the strict most.
  areas: Record<string, string | null>;
  points: Record<string, number>;
}

export interface KinState {
  version: number;
  phase: KinPhase;
  options: KinOptions;
  players: Record<string, KinPlayer>;
  // Player ids in turn order ("natural order"); set when the game starts. Empty in the lobby.
  order: string[];
  // Join order in the lobby.
  seats: string[];
  rng: Rng;
  round: number;
  cards: Record<string, Card>;
  // Placed buildings and armies on the world board (the Ark board counts as tile -1).
  buildings: Building[];
  armies: Army[];
  // Cards other than characters: technologies, blueprints, faction effects, treaties, action and event cards, ...
  items: Item[];
  // Indexed by tile index (see world.ts); empty until the game starts.
  tiles: Tile[];
  // Ruins, treasure blocks and relic blocks; created by the first Archeology event.
  blocks?: Block[];
  // The law deck, its discard pile and the enacted law; created by the first Council event.
  laws?: { deck: string[]; discard: string[]; enacted: string | null };
  tactics?: TacticsBoard;
  subterfuge?: SubterfugeBoard;
  // "giver>receiver" for every Trade Treaty that was given (Doropolopolos).
  tradeGiven?: string[];
  // Calculators predictions of this round, and the buildings Nitrosium sabotaged for the rest of the round.
  predictions?: Prediction[];
  sabotaged?: string[];
  // Power set at Seasons Change for characters whose power is dynamic (Khaz, Gottrek).
  charPower?: Record<string, number>;
  // Once-per-chapter abilities (Carvano): character id -> number of chapters that were finished when it was last used.
  chapterUsed?: Record<string, number>;
  // Birchawe, Nature's Splendour: character id -> the character whose ability it has until the end of the round.
  borrowed?: Record<string, string>;
  // Chosen Thrall (Deep Ones): Deep Ones player id -> the character they secretly chose.
  thralls?: Record<string, string>;
  world: WorldState | null;
  // Null until the setup is finished.
  play: PlayState | null;
  // The chapter being played and the chapters that were won; the result is set once the game is won.
  chapter?: ChapterState;
  commonwealth?: CommonwealthState;
  kingdom?: KingdomState;
  exploration?: ExplorationState;
  empire?: EmpireState;
  result?: GameResult | null;
  // How many actions were done in this lobby. The actions themselves are not kept: they made long games too large to save.
  eventCount: number;
  // What happened in this game, for the History tab; empty in the lobby.
  history: HistoryEntry[];
  // The latest messages, across chapters. Not part of a save file.
  resultMessages?: ResultMessage[];
  // Identifies the game in the statistics, also after it was saved and loaded elsewhere. Set when the game starts.
  gameId?: string;
  recorded: boolean;
}

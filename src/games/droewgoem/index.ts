import type { Actor, Context, GameModule } from "../types";
import { favoredQuestionAnswers, listFavoredQuestionCategories } from "../../favored-questions";
import {
  addFavoredWordVote, favoredWordKey, listManagedFavoredWords, loadFavoredWordVoteStatuses,
  normalizeFavoredWord, type FavoredWord, type FavoredWordVoteStatus
} from "../../favored-word-votes";
import { FAVORED_QUESTION_CATEGORIES, type FavoredQuestionCategory } from "../favored-questions.generated";
import { BUILTIN_WORDS } from "../word-catalog.generated";
import { DROEWGOEM_WORDS } from "./words.generated";
import { InvalidStrokeContinuation } from "./tile-store";
import { DRAWING_COORDINATE_MAX, MAX_BRUSH_WIDTH } from "./raster";

type Mode = "rounds" | "telephone";
type Step = "select" | "draw" | "guess" | "reveal" | "error";
type Point = [number, number];
interface Stroke { id: string; color: string; width: number; points: Point[]; tool?: "fill" }
interface Player { id: string; username: string; active: boolean; score: number; correct: number }
interface Choice extends FavoredWord { preSentence: string; current: boolean }
interface Selection {
  choices: Choice[];
  selected: Choice[];
  groups?: Choice[][];
  picks?: (number | null)[];
}
export interface DrawingMeta { id: string; revision: number; undoCount: number; hasDrawing: boolean }
interface Entry { playerId: string; kind: "draw" | "guess"; strokes: Stroke[]; text: string; drawing?: DrawingMeta; sealed?: boolean }
interface Chain { ownerId: string; prompt: string; entries: Entry[] }
interface Draft { strokes: Stroke[]; text: string; done: boolean; drawing?: DrawingMeta }
interface Recommendation extends FavoredWord { id: string; username: string; question: string }
interface PendingVote { actorId: string; category: string; word: string; status: FavoredWordVoteStatus }
interface GuessMessage {
  id: number; username: string; text: string; channel?: "victory";
  hintRecipientId?: string; hintId?: number;
}
interface Reaction { id: number; userId?: string; username: string; emoji: string; at?: number }

export interface DroewgoemState {
  phase: "lobby" | "playing" | "results";
  mode: Mode;
  blindMode: boolean;
  step: Step;
  players: Player[];
  rounds: number;
  drawSeconds: number;
  telephoneWords: number;
  telephoneDrawSeconds: number;
  telephoneGuessSeconds: number;
  catalog: FavoredQuestionCategory[];
  catalogLoaded: boolean;
  questions: Record<string, FavoredQuestionCategory>;
  answers: Record<string, string | null>;
  answerNames: Record<string, string>;
  pool: Choice[];
  fallback: Choice[];
  bannedWordKeys: string[] | null;
  offeredFresh: string[];
  used: string[];
  selections: Record<string, Selection>;
  round: number;
  drawerIndex: number;
  deadline: number;
  persistAt: number;
  startedAt: number;
  hintSeed?: number;
  hintBroadcastCount?: number;
  guesses: Record<string, number[]>;
  messages: GuessMessage[];
  victoryMessages: GuessMessage[];
  reactions: Reaction[];
  lastReaction: Record<string, number>;
  nextMessage: number;
  strokes: Stroke[];
  drawing?: DrawingMeta;
  drawingFormat?: "tiles";
  chains: Chain[];
  stage: number;
  drafts: Record<string, Draft>;
  revealChain: number;
  revealEntry: number;
  recommendations: Recommendation[];
  voteStatuses: Record<string, FavoredWordVoteStatus>;
  pendingVotes: Record<string, PendingVote>;
  recorded: boolean;
  error: string | null;
}

const MAX_PLAYERS = 20;
const MAX_STROKES = 100;
const MAX_POINTS = 1000;
const SELECT_MS = 30_000;
const EMOJI = [
  "👍", "👏", "😄", "❤️", "😂", "😍",
  "😮", "😲", "🤔", "😎", "🥳", "🤩",
  "😁", "😅", "🤣", "😭", "😢", "😡",
  "😱", "🙌", "👎", "🤯", "🙈", "🎉",
  "🔥", "💯", "💪", "🤗", "🙏", "✨"
];
const normalize = normalizeFavoredWord;
const activePlayers = (state: DroewgoemState) => state.players.filter(player => player.active);
const playerFor = (state: DroewgoemState, id: string) => state.players.find(player => player.id === id && player.active);
const currentDrawer = (state: DroewgoemState) => state.players[state.drawerIndex];
const selectionCount = (state: DroewgoemState) => state.mode === "telephone" ? state.telephoneWords : Math.min(state.round, 3);
const newDrawing = (): DrawingMeta => ({ id: crypto.randomUUID(), revision: 0, undoCount: 0, hasDrawing: false });
const prompt = (items: Choice[]) => items.map((item, index) => index ? `${item.preSentence} ${item.word}` : item.word).join(" ");

function oneLetterOff(guess: string, word: string): boolean {
  const left = Array.from(normalize(guess));
  const right = Array.from(normalize(word));
  if (Math.abs(left.length - right.length) > 1) return false;
  let i = 0;
  let j = 0;
  let changed = false;
  while (i < left.length || j < right.length) {
    if (left[i] === right[j]) { i++; j++; continue; }
    if (changed) return false;
    changed = true;
    if (left.length === right.length) {
      if (!/^\p{L}$/u.test(left[i]) || !/^\p{L}$/u.test(right[j])) return false;
      i++; j++;
    } else if (left.length > right.length) {
      if (!/^\p{L}$/u.test(left[i])) return false;
      i++;
    } else {
      if (!/^\p{L}$/u.test(right[j])) return false;
      j++;
    }
  }
  return changed;
}

function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer); while (buffer[0] >= limit);
  return buffer[0] % max;
}

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function hintOrder(state: DroewgoemState): { answer: number; position: number }[] {
  const selected = state.selections[currentDrawer(state)?.id]?.selected ?? [];
  const words: { answer: number; position: number }[][] = [];
  for (const [answer, item] of selected.entries()) {
    let word: { answer: number; position: number }[] = [];
    for (const [position, character] of Array.from(item.word).entries()) {
      if (/\s/u.test(character)) {
        if (word.length) words.push(word);
        word = [];
      } else if (/\p{L}/u.test(character)) word.push({ answer, position });
    }
    if (word.length) words.push(word);
  }
  const total = Math.floor(words.reduce((sum, word) => sum + word.length, 0) * 3 / 10);
  let seed = (state.hintSeed ?? state.startedAt) >>> 0 || 0x9e3779b9;
  const shuffle = <T>(items: T[]) => {
    for (let i = items.length - 1; i > 0; i--) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const j = Math.floor((seed >>> 0) / 0x100000000 * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  };
  shuffle(words);
  for (const word of words) shuffle(word);
  const order: { answer: number; position: number }[] = [];
  for (let i = 0; order.length < total; i++) {
    for (const word of words) {
      if (word[i]) order.push(word[i]);
      if (order.length === total) break;
    }
  }
  return order;
}

function hintProgress(state: DroewgoemState, total: number, now: number) {
  const duration = state.deadline - 10_000 - state.startedAt;
  if (!total || duration <= 0) return { count: 0, next: 0 };
  const elapsed = Math.max(0, Math.min(duration, now - state.startedAt));
  const count = Math.floor(elapsed * total / duration);
  return { count, next: count < total ? state.startedAt + Math.ceil((count + 1) * duration / total) : 0 };
}

function otherGameWords(state: DroewgoemState): Choice[] {
  if (!state.bannedWordKeys) return [];
  const banned = new Set(state.bannedWordKeys);
  const categories = new Map((state.catalog.length ? state.catalog : FAVORED_QUESTION_CATEGORIES).map(item => [item.category, item]));
  return BUILTIN_WORDS.flatMap(item => {
    const category = categories.get(item.category);
    return category && !banned.has(favoredWordKey(item.category, item.word))
      ? [{ ...item, preSentence: category.preSentence, current: false }] : [];
  });
}

function chooseOptions(state: DroewgoemState, selected: Choice[], category?: string, additionalWords = otherGameWords(state)): Choice[] | null {
  const excluded = new Set(selected.map(item => normalize(item.word)));
  const excludedCategories = new Set(selected.map(item => item.category));
  const used = new Set(state.used);
  const offered = new Set(state.offeredFresh);
  const inCategory = (item: Choice) => (category === undefined || item.category === category) &&
    !excludedCategories.has(item.category) && !excluded.has(normalize(item.word));
  const prioritized = (items: Choice[]) => [
    ...shuffled(items.filter(item => !used.has(normalize(item.word)))),
    ...shuffled(items.filter(item => used.has(normalize(item.word))))
  ];
  const fresh = state.pool.filter(item => item.current && inCategory(item));
  const candidates = [
    ...fresh.filter(item => !offered.has(favoredWordKey(item.category, item.word))),
    ...prioritized(state.pool.filter(item => !item.current && inCategory(item))),
    ...prioritized(state.fallback.filter(inCategory)),
    ...prioritized(additionalWords.filter(inCategory)),
    ...prioritized(fresh.filter(item => offered.has(favoredWordKey(item.category, item.word))))
  ];
  const chosen: Choice[] = [];
  for (const item of candidates) {
    if (chosen.length === 3) break;
    const key = normalize(item.word);
    if (chosen.some(other => normalize(other.word) === key)) continue;
    chosen.push(item);
  }
  return chosen.length === 3 ? shuffled(chosen) : null;
}

function markFreshOffered(state: DroewgoemState, choices: Choice[]) {
  const offered = new Set(state.offeredFresh);
  for (const choice of choices) {
    if (choice.current) offered.add(favoredWordKey(choice.category, choice.word));
  }
  state.offeredFresh = [...offered];
}

function newSelection(state: DroewgoemState): Selection | null {
  const count = selectionCount(state);
  const additionalWords = otherGameWords(state);
  const words = [...state.pool, ...state.fallback, ...additionalWords];
  const categoryWords = new Map<string, Set<string>>();
  for (const item of words) {
    if (!categoryWords.has(item.category)) categoryWords.set(item.category, new Set());
    categoryWords.get(item.category)!.add(normalize(item.word));
  }
  const eligible = [...categoryWords].filter(([, values]) => values.size >= 3).map(([category]) => category);
  const offered = new Set(state.offeredFresh);
  const freshCategories = [...new Set(state.pool.filter(item =>
    item.current && !offered.has(favoredWordKey(item.category, item.word))
  ).map(item => item.category))];
  if (freshCategories.some(category => !eligible.includes(category))) {
    if (count > 1 || state.bannedWordKeys !== null) return null;
    const choices = chooseOptions(state, [], undefined, additionalWords);
    if (!choices) return null;
    markFreshOffered(state, choices);
    return { choices, selected: [] };
  }
  const ordered = [
    ...freshCategories.filter(category => eligible.includes(category)),
    ...shuffled(eligible.filter(category => !freshCategories.includes(category)))
  ].slice(0, count);
  if (count === 1 && ordered.length === 0) {
    if (state.bannedWordKeys !== null) return null;
    const choices = chooseOptions(state, [], undefined, additionalWords);
    if (!choices) return null;
    markFreshOffered(state, choices);
    return { choices, selected: [] };
  }
  if (ordered.length < count) return null;
  const groups: Choice[][] = [];
  for (const category of ordered) {
    const options = chooseOptions(state, [], category, additionalWords);
    if (!options) return null;
    const preSentence = options[0].preSentence;
    groups.push(options.map(item => ({ ...item, preSentence })));
  }
  markFreshOffered(state, groups.flat());
  return count === 1
    ? { choices: groups[0], selected: [] }
    : { choices: groups[0], selected: [], groups, picks: groups.map(() => null) };
}

function selectionError(state: DroewgoemState) {
  state.step = "error";
  state.deadline = 0;
  state.error = "Not enough eligible distinct words or categories. Return to the lobby and add or restore Favored Words.";
}

function prepareSelection(state: DroewgoemState, ids: string[], now: number) {
  state.step = "select";
  state.selections = {};
  for (const id of ids) {
    const selection = newSelection(state);
    if (!selection) { selectionError(state); return; }
    state.selections[id] = selection;
  }
  state.deadline = now + SELECT_MS;
}

function selectChoice(state: DroewgoemState, selection: Selection, index: number, groupIndex?: number): boolean {
  const { groups, picks } = selection;
  if (groups && picks) {
    if (!picks.includes(null)) return false;
    const group = groupIndex ?? picks.indexOf(null);
    const choice = groups[group]?.[index];
    if (!choice || picks.some((pick, other) =>
      other !== group && pick !== null && normalize(groups[other][pick].word) === normalize(choice.word))) return false;
    picks[group] = index;
    selection.selected = picks.flatMap((pick, i) => pick === null ? [] : [groups[i][pick]]);
    const next = picks.indexOf(null);
    selection.choices = next < 0 ? [] : groups[next];
    return true;
  }
  const choice = selection.choices[index];
  if (!choice || selection.selected.some(item => item.category === choice.category)) return false;
  selection.selected.push(choice);
  if (selection.selected.length < selectionCount(state)) {
    const choices = chooseOptions(state, selection.selected);
    if (!choices) { selectionError(state); return true; }
    markFreshOffered(state, choices);
    selection.choices = choices;
  } else selection.choices = [];
  return true;
}

function allSelectionsDone(state: DroewgoemState) {
  return Object.values(state.selections).every(selection => selection.selected.length === selectionCount(state));
}

function selectionView(state: DroewgoemState, selection: Selection) {
  const { groups, picks } = selection;
  return {
    choices: selection.choices.map(item => item.word), selected: selection.selected.map(item => item.word),
    total: selectionCount(state),
    groups: groups && picks ? groups.map((group, i) => ({
      prefix: i ? group[0].preSentence : "",
      selected: picks[i],
      choices: group.map(choice => ({
        word: choice.word,
        disabled: picks.some((pick, other) => other !== i && pick !== null &&
          normalize(groups[other][pick].word) === normalize(choice.word))
      }))
    })) : undefined
  };
}

function startDrawing(state: DroewgoemState, now: number) {
  for (const selection of Object.values(state.selections)) {
    for (const item of selection.selected) state.used.push(normalize(item.word));
  }
  state.startedAt = now;
  state.step = "draw";
  state.strokes = [];
  state.drawing = state.mode === "rounds" && state.drawingFormat === "tiles" ? newDrawing() : undefined;
  state.guesses = {};
  state.reactions = [];
  if (state.mode === "rounds") {
    state.deadline = now + state.drawSeconds * 1000;
    state.hintSeed = randomInt(0x100000000);
    state.hintBroadcastCount = 0;
  } else {
    state.chains = state.players.map(player => ({
      ownerId: player.id, prompt: prompt(state.selections[player.id].selected), entries: []
    }));
    state.stage = 0;
    state.drafts = Object.fromEntries(state.players.map(player => [player.id, {
      strokes: [], text: "", done: false, drawing: state.drawingFormat === "tiles" ? newDrawing() : undefined
    }]));
    state.deadline = now + state.telephoneDrawSeconds * 1000;
  }
}

function beginRoundTurn(state: DroewgoemState, now: number) {
  state.victoryMessages = [];
  while (state.drawerIndex < state.players.length && !state.players[state.drawerIndex].active) state.drawerIndex++;
  if (state.drawerIndex >= state.players.length) {
    state.round++;
    state.drawerIndex = 0;
    if (state.round > state.rounds || activePlayers(state).length === 0) { finishGame(state); return; }
    while (state.drawerIndex < state.players.length && !state.players[state.drawerIndex].active) state.drawerIndex++;
  }
  prepareSelection(state, [state.players[state.drawerIndex].id], now);
}

function finishGame(state: DroewgoemState) {
  state.phase = "results";
  state.step = state.mode === "telephone" ? "reveal" : "draw";
  state.deadline = 0;
  state.revealChain = 0;
  state.revealEntry = 0;
}

function nextRoundTurn(state: DroewgoemState, now: number) {
  state.drawerIndex++;
  beginRoundTurn(state, now);
}

function chainIndex(state: DroewgoemState, playerIndex: number): number {
  return (playerIndex - state.stage + state.players.length) % state.players.length;
}

function advanceTelephone(state: DroewgoemState, now: number) {
  const kind = state.stage % 2 === 0 ? "draw" : "guess";
  state.players.forEach((player, index) => {
    const draft = state.drafts[player.id];
    state.chains[chainIndex(state, index)].entries.push({
      playerId: player.id, kind, strokes: draft?.strokes ?? [], text: draft?.text ?? "",
      drawing: kind === "draw" ? draft?.drawing : undefined
    });
  });
  state.stage++;
  if (state.stage >= state.players.length) { finishGame(state); return; }
  state.step = state.stage % 2 === 0 ? "draw" : "guess";
  state.drafts = Object.fromEntries(state.players.map(player => [player.id, {
    strokes: [], text: "", done: !player.active,
    drawing: state.step === "draw" && state.drawingFormat === "tiles" ? newDrawing() : undefined
  }]));
  state.startedAt = now;
  state.deadline = now + (state.step === "draw" ? state.telephoneDrawSeconds : state.telephoneGuessSeconds) * 1000;
}

function allTelephoneDone(state: DroewgoemState) {
  return activePlayers(state).every(player => state.drafts[player.id]?.done);
}

function advanceDeadline(state: DroewgoemState, now: number): boolean {
  if (state.phase !== "playing" || !state.deadline || now < state.deadline) return false;
  if (state.step === "select") {
    for (const selection of Object.values(state.selections)) {
      while (selection.selected.length < selectionCount(state) && state.step === "select") {
        const available = selection.choices.map((choice, index) => ({ choice, index })).filter(({ choice }) =>
          !selection.selected.some(item => normalize(item.word) === normalize(choice.word)));
        if (!available.length || !selectChoice(state, selection, available[randomInt(available.length)].index)) {
          selectionError(state);
        }
      }
    }
    if (state.step === "select") startDrawing(state, now);
  } else if (state.mode === "rounds" && state.step === "draw") nextRoundTurn(state, now);
  else if (state.mode === "telephone" && (state.step === "draw" || state.step === "guess")) advanceTelephone(state, now);
  return true;
}

function parseStroke(value: unknown): Stroke | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  if (typeof input.id !== "string" || !/^[a-zA-Z0-9-]{1,48}$/.test(input.id) ||
      typeof input.color !== "string" || !/^#[0-9a-f]{6}$/i.test(input.color) ||
      (input.tool !== undefined && input.tool !== "fill") ||
      typeof input.width !== "number" || !Number.isFinite(input.width) || input.width < 1 || input.width > MAX_BRUSH_WIDTH ||
      !Array.isArray(input.points) || input.points.length < 1 || input.points.length > 24 ||
      (input.tool === "fill" && input.points.length !== 1)) return null;
  const points: Point[] = [];
  for (const point of input.points) {
    if (!Array.isArray(point) || point.length !== 2 ||
        typeof point[0] !== "number" || typeof point[1] !== "number" ||
        !Number.isInteger(point[0]) || !Number.isInteger(point[1]) ||
        point[0] < 0 || point[0] > DRAWING_COORDINATE_MAX || point[1] < 0 || point[1] > DRAWING_COORDINATE_MAX) return null;
    points.push([point[0], point[1]]);
  }
  return { id: input.id, color: input.color, width: input.width, points, ...(input.tool === "fill" ? { tool: "fill" } : {}) };
}

function rank(state: DroewgoemState, player: Player) {
  return 1 + state.players.filter(other => other.score > player.score).length;
}

function sourceForChain(chain: Chain, kind: "draw" | "guess") {
  const entry = [...chain.entries].reverse().find(item =>
    item.kind === kind && (kind === "draw" ? item.strokes.length > 0 || !!item.drawing?.hasDrawing : item.text.trim().length > 0)
  );
  return entry ?? (kind === "guess" ? { playerId: chain.ownerId, kind, strokes: [], text: chain.prompt } : null);
}

export function canViewDrawing(state: DroewgoemState, viewerId: string, boardId: string) {
  if (state.phase === "playing" && state.mode === "rounds" && state.step === "draw") {
    return state.drawing?.id === boardId;
  }
  if (state.mode !== "telephone") return false;
  if (state.phase === "results") {
    const chain = state.chains[state.revealChain];
    return !!chain && chain.entries.slice(0, state.revealEntry).some(entry => entry.drawing?.id === boardId);
  }
  if (state.phase !== "playing" || !playerFor(state, viewerId)) return false;
  const index = state.players.findIndex(player => player.id === viewerId);
  const chain = state.chains[chainIndex(state, index)];
  const source = chain && state.stage > 0 ? sourceForChain(chain, state.step === "guess" ? "draw" : "guess") : null;
  return state.drafts[viewerId]?.drawing?.id === boardId || source?.drawing?.id === boardId;
}

export function drawingReferences(state: DroewgoemState) {
  const active = new Set<string>();
  const archived = new Set<string>();
  if (state.drawing) active.add(state.drawing.id);
  for (const draft of Object.values(state.drafts)) if (draft.drawing) active.add(draft.drawing.id);
  for (const chain of state.chains) for (const entry of chain.entries) if (entry.drawing) archived.add(entry.drawing.id);
  return { active, archived };
}

export function reconcileDrawingMetadata(state: DroewgoemState, info: (id: string) => Omit<DrawingMeta, "id">) {
  const update = (drawing?: DrawingMeta) => { if (drawing) Object.assign(drawing, info(drawing.id)); };
  update(state.drawing);
  for (const draft of Object.values(state.drafts)) update(draft.drawing);
  for (const chain of state.chains) for (const entry of chain.entries) update(entry.drawing);
}

function createState(): DroewgoemState {
  return {
    phase: "lobby", mode: "rounds", blindMode: false, step: "select", players: [], rounds: 3, drawSeconds: 80,
    telephoneWords: 2, telephoneDrawSeconds: 120, telephoneGuessSeconds: 40, catalog: [], catalogLoaded: false,
    questions: {}, answers: {}, answerNames: {}, pool: [], fallback: [], bannedWordKeys: null, offeredFresh: [], used: [], selections: {}, round: 1,
    drawerIndex: 0, deadline: 0, persistAt: 0, startedAt: 0, guesses: {}, messages: [], victoryMessages: [], reactions: [],
    lastReaction: {}, nextMessage: 0, strokes: [], drawing: undefined, drawingFormat: undefined, chains: [], stage: 0, drafts: {},
    revealChain: 0, revealEntry: 0, recommendations: [], voteStatuses: {}, pendingVotes: {},
    recorded: false, error: null
  };
}

export const droewgoem: GameModule<DroewgoemState> = {
  info: { id: "droewgoem", name: "Droewgoem", description: "Draw, guess and pass pictures around.", maxPlayers: MAX_PLAYERS },
  perViewer: true,
  create: createState,

  migrate(state) {
    state.answerNames ??= {};
    state.victoryMessages ??= [];
    state.blindMode ??= false;
    state.telephoneWords ??= state.phase === "playing" && state.mode === "telephone" && state.step === "select" ? 3 : 2;
    state.bannedWordKeys ??= null;
    state.offeredFresh ??= [];
  },

  async prepareConnection(state, userId, env) {
    if (state.questions[userId]) return false;
    if (!state.catalogLoaded) {
      state.catalog = await listFavoredQuestionCategories(env.DB);
      state.catalogLoaded = true;
    }
    if (state.questions[userId]) return false;
    const catalog = state.catalog.length ? state.catalog : FAVORED_QUESTION_CATEGORIES;
    state.questions[userId] = catalog[randomInt(catalog.length)];
    return true;
  },

  async prepare(state, actor, message, env) {
    if (state.phase === "lobby" && message.type === "seat" && !state.catalogLoaded) {
      state.catalog = await listFavoredQuestionCategories(env.DB);
      state.catalogLoaded = true;
    }
    if (state.phase === "lobby" && message.type === "start" && actor.isHost && activePlayers(state).length >= 2) {
      const managed = await listManagedFavoredWords(env.DB);
      const banned = new Set(managed.filter(item => item.banned).map(item => favoredWordKey(item.category, item.word)));
      const categories = new Map((state.catalog.length ? state.catalog : FAVORED_QUESTION_CATEGORIES).map(item => [item.category, item]));
      const current = favoredQuestionAnswers(state.questions, state.answers, state.answerNames, state.players)
        .map(({ question, word }) => ({ category: question.category, word, preSentence: question.preSentence, current: true }));
      const shared = managed.filter(item => !item.banned).flatMap(item => {
        const category = categories.get(item.category);
        return category ? [{ category: item.category, word: item.word, preSentence: category.preSentence, current: false }] : [];
      });
      state.pool = [...current, ...shared];
      state.fallback = DROEWGOEM_WORDS.flatMap(item => {
        const category = categories.get(item.category);
        return category && !banned.has(favoredWordKey(item.category, item.word))
          ? [{ ...item, preSentence: category.preSentence, current: false }] : [];
      });
      state.bannedWordKeys = [...banned];
      const targets = current.map(item => ({ ...item, wordKey: normalize(item.word) }));
      state.voteStatuses = Object.fromEntries(await loadFavoredWordVoteStatuses(env.DB, targets, state.players.map(player => player.id)));
    }
    if (state.phase === "results" && message.type === "recommendation_vote" &&
        playerFor(state, actor.userId) && !actor.userId.startsWith("bot-")) {
      const id = typeof message.id === "string" ? message.id : "";
      const recommendation = state.recommendations.find(item => item.id === id);
      if (!recommendation) return;
      const key = favoredWordKey(recommendation.category, recommendation.word);
      if (state.voteStatuses[key]?.votedBy.includes(actor.userId)) return;
      const status = await addFavoredWordVote(env.DB, recommendation, actor.userId);
      state.pendingVotes[JSON.stringify([actor.userId, id])] = {
        actorId: actor.userId, category: recommendation.category, word: recommendation.word, status
      };
    }
  },

  handle(state, actor, message, context) {
    const now = Date.now();
    if (advanceDeadline(state, now)) return "save";
    const player = playerFor(state, actor.userId);
    switch (message.type) {
      case "seat": {
        if (state.phase !== "lobby" || player) return "ignore";
        if (state.players.length >= MAX_PLAYERS) return { error: "The game is full." };
        state.players.push({ id: actor.userId, username: actor.username, active: true, score: 0, correct: 0 });
        const catalog = state.catalog.length ? state.catalog : FAVORED_QUESTION_CATEGORIES;
        state.questions[actor.userId] ??= catalog[randomInt(catalog.length)];
        return "save";
      }
      case "unseat":
        if (state.phase !== "lobby" || !player) return "ignore";
        state.players = state.players.filter(item => item.id !== actor.userId);
        return "save";
      case "question_answer": {
        if (state.phase !== "lobby" || !state.questions[actor.userId]) return "ignore";
        if (message.word === null) {
          state.answers[actor.userId] = null;
          state.answerNames[actor.userId] = actor.username;
          return "save";
        }
        if (typeof message.word !== "string") return { error: "Enter an answer or skip the question." };
        const word = message.word.trim().replace(/\s+/g, " ");
        if (!word || word.length > 60) return { error: "Your answer must be 1–60 characters." };
        state.answers[actor.userId] = word;
        state.answerNames[actor.userId] = actor.username;
        return "save";
      }
      case "settings": {
        if (state.phase !== "lobby" || !actor.isAdmin) return "ignore";
        if (!["mode", "blindMode", "rounds", "drawSeconds", "telephoneWords", "telephoneDrawSeconds", "telephoneGuessSeconds"].some(key => key in message)) {
          return { error: "Choose a setting to update." };
        }
        const mode = message.mode === undefined ? state.mode : message.mode;
        const blindMode = message.blindMode === undefined ? state.blindMode : message.blindMode;
        const rounds = message.rounds === undefined ? state.rounds : message.rounds;
        const drawSeconds = message.drawSeconds === undefined ? state.drawSeconds : message.drawSeconds;
        const telephoneWords = message.telephoneWords === undefined ? state.telephoneWords : message.telephoneWords;
        const telephoneDrawSeconds = message.telephoneDrawSeconds === undefined ? state.telephoneDrawSeconds : message.telephoneDrawSeconds;
        const telephoneGuessSeconds = message.telephoneGuessSeconds === undefined ? state.telephoneGuessSeconds : message.telephoneGuessSeconds;
        if (typeof blindMode !== "boolean") return { error: "Blind mode must be on or off." };
        if (typeof telephoneWords !== "number" || !Number.isInteger(telephoneWords) || telephoneWords < 1 || telephoneWords > 4) {
          return { error: "Choose 1–4 words for Telephone." };
        }
        if ((mode !== "rounds" && mode !== "telephone") ||
            typeof rounds !== "number" || !Number.isInteger(rounds) || rounds < 1 || rounds > 10 ||
            ![drawSeconds, telephoneDrawSeconds, telephoneGuessSeconds].every(value =>
              typeof value === "number" && Number.isInteger(value) && value >= 15 && value <= 300)) {
          return { error: "Choose 1–10 rounds and timers between 15 and 300 seconds." };
        }
        state.mode = mode;
        state.blindMode = blindMode;
        state.rounds = rounds;
        state.drawSeconds = drawSeconds as number;
        state.telephoneWords = telephoneWords;
        state.telephoneDrawSeconds = telephoneDrawSeconds as number;
        state.telephoneGuessSeconds = telephoneGuessSeconds as number;
        return "save";
      }
      case "start": {
        if (state.phase !== "lobby" || !actor.isHost) return "ignore";
        if (activePlayers(state).length < 2) return { error: "At least two players must join." };
        state.drawingFormat = context.drawing ? "tiles" : undefined;
        state.recommendations = favoredQuestionAnswers(state.questions, state.answers, state.answerNames, state.players)
          .map(({ id, username, question, word }) => ({ id, username, category: question.category, question: question.question, word }));
        state.phase = "playing";
        state.round = 1;
        state.drawerIndex = 0;
        state.used = [];
        state.offeredFresh = [];
        state.messages = [];
        state.recorded = false;
        state.error = null;
        if (state.mode === "rounds") beginRoundTurn(state, now);
        else prepareSelection(state, state.players.map(item => item.id), now);
        return "save";
      }
      case "add_player": {
        if (!actor.isAdmin || state.phase !== "playing" || state.mode !== "rounds") return "ignore";
        const id = typeof message.userId === "string" ? message.userId : "";
        const username = context.connected.get(id);
        if (!username || state.players.some(item => item.id === id)) return { error: "That spectator is not available." };
        if (state.players.length >= MAX_PLAYERS) return { error: "The game is full." };
        state.players.push({ id, username, active: true, score: 0, correct: 0 });
        return "save";
      }
      case "choose": {
        if (state.phase !== "playing" || state.step !== "select" || !player) return "ignore";
        const selection = state.selections[actor.userId];
        if (!selection || !Number.isInteger(message.index) || typeof message.index !== "number" ||
            (message.group !== undefined && (typeof message.group !== "number" || !Number.isInteger(message.group) ||
              !selection.groups || !selection.groups[message.group])) ||
            !selectChoice(state, selection, message.index, typeof message.group === "number" ? message.group : undefined)) {
          return { error: "Choose one of the available words." };
        }
        if (state.step === "select" && allSelectionsDone(state)) startDrawing(state, now);
        return "save";
      }
      case "stroke":
      case "undo":
      case "clear": {
        if (state.phase !== "playing" || state.step !== "draw" || !player) return "ignore";
        const draft = state.mode === "telephone" ? state.drafts[actor.userId] : null;
        if (state.mode === "rounds" && currentDrawer(state)?.id !== actor.userId) return "ignore";
        if (state.mode === "telephone" && !draft) return "ignore";
        const strokes = draft ? draft.strokes : state.strokes;
        const drawing = draft ? draft.drawing : state.drawing;
        if (state.drawingFormat === "tiles") {
          if (!drawing || !context.drawing) return { error: "Drawing storage is unavailable. Please reconnect." };
          if (message.type === "stroke") {
            const stroke = parseStroke(message.stroke);
            if (!stroke) return { error: "Invalid drawing stroke." };
            try {
              Object.assign(drawing, context.drawing.apply(drawing.id, stroke));
            } catch (error) {
              if (error instanceof InvalidStrokeContinuation) return { error: "Invalid drawing stroke." };
              throw error;
            }
            context.drawing.emit({ boardId: drawing.id, actorId: actor.userId, mode: state.mode, ...drawing, stroke });
            state.persistAt ||= now + 1000;
            return "volatile";
          }
          if (message.type === "undo") {
            const result = context.drawing.undo(drawing.id);
            if (!result) return "ignore";
            Object.assign(drawing, result);
          } else {
            drawing.revision = context.drawing.clear(drawing.id);
            drawing.undoCount = 0;
            drawing.hasDrawing = false;
          }
          context.drawing.emit({ boardId: drawing.id, actorId: actor.userId, mode: state.mode, ...drawing });
          return "save";
        }
        if (message.type === "stroke") {
          const stroke = parseStroke(message.stroke);
          if (!stroke) return { error: "Invalid drawing stroke." };
          const previous = strokes[strokes.length - 1];
          const continuing = previous?.id === stroke.id;
          if (continuing && (previous.color !== stroke.color || previous.width !== stroke.width ||
              previous.tool === "fill" || stroke.tool === "fill")) return { error: "Invalid drawing stroke." };
          if ((!continuing && strokes.length >= MAX_STROKES) ||
              strokes.reduce((count, item) => count + item.points.length, 0) + stroke.points.length > MAX_POINTS) {
            return { error: "Drawing limit reached. Undo or clear to continue." };
          }
          if (continuing) previous.points.push(...stroke.points.slice(1));
          else strokes.push(stroke);
          state.persistAt ||= now + 1000;
          return "volatile";
        } else if (message.type === "undo") {
          const id = strokes[strokes.length - 1]?.id;
          if (!id) return "ignore";
          while (strokes[strokes.length - 1]?.id === id) strokes.pop();
        } else strokes.length = 0;
        return "save";
      }
      case "guess": {
        if (state.phase !== "playing" || state.mode !== "rounds" || state.step !== "draw" || !player) return "ignore";
        if (typeof message.text !== "string") return { error: "Enter a guess." };
        const text = message.text.trim().replace(/\s+/g, " ");
        if (!text || text.length > 120) return { error: "Guesses must be 1–120 characters." };
        const words = state.selections[currentDrawer(state).id].selected;
        if (currentDrawer(state).id === actor.userId || (state.guesses[actor.userId]?.length ?? 0) === words.length) {
          state.victoryMessages.push({ id: ++state.nextMessage, username: actor.username, text, channel: "victory" });
          state.victoryMessages = state.victoryMessages.slice(-100);
          return "save";
        }
        const index = words.findIndex(item => normalize(item.word) === normalize(text));
        if (index >= 0) {
          const guessed = (state.guesses[actor.userId] ??= []);
          if (guessed.includes(index)) return { error: "You already guessed that word." };
          guessed.push(index);
          player.score += Math.round(30 * Math.max(0, state.deadline - now) / (state.drawSeconds * 1000));
          player.correct++;
          currentDrawer(state).score += 10;
          state.messages.push({ id: ++state.nextMessage, username: actor.username,
            text: guessed.length === words.length ? "correctly guessed the sentence!" : "correctly guessed a word!" });
        } else {
          const entry: GuessMessage = { id: ++state.nextMessage, username: actor.username, text };
          if (words.some((item, wordIndex) => !(state.guesses[actor.userId] ?? []).includes(wordIndex) &&
              oneLetterOff(text, item.word))) {
            entry.hintRecipientId = actor.userId;
            entry.hintId = ++state.nextMessage;
          }
          state.messages.push(entry);
        }
        state.messages = state.messages.slice(-100);
        const guessers = activePlayers(state).filter(item => item.id !== currentDrawer(state).id);
        if (guessers.length && guessers.every(item => state.guesses[item.id]?.length === words.length)) nextRoundTurn(state, now);
        return "save";
      }
      case "telephone_text": {
        if (state.phase !== "playing" || state.mode !== "telephone" || state.step !== "guess" || !player) return "ignore";
        const draft = state.drafts[actor.userId];
        if (!draft || draft.done) return "ignore";
        if (typeof message.text !== "string" || message.text.length > 200) return { error: "Guesses must be at most 200 characters." };
        draft.text = message.text;
        state.persistAt ||= now + 1000;
        return "volatile";
      }
      case "finished": {
        if (state.phase !== "playing" || state.mode !== "telephone" || (state.step !== "draw" && state.step !== "guess") || !player) return "ignore";
        const draft = state.drafts[actor.userId];
        if (!draft || draft.done || message.done !== true) return "ignore";
        draft.done = true;
        if (allTelephoneDone(state)) advanceTelephone(state, now);
        return "save";
      }
      case "reaction": {
        if (state.phase !== "playing" || state.mode !== "rounds" || state.step !== "draw" ||
            !context.connected.has(actor.userId) || typeof message.emoji !== "string" || !EMOJI.includes(message.emoji)) return "ignore";
        if (now - (state.lastReaction[actor.userId] ?? 0) < 2000) return { error: "Please wait before sending another reaction." };
        state.lastReaction[actor.userId] = now;
        state.reactions = state.reactions.filter(reaction => reaction.at !== undefined && now - reaction.at < 4000);
        state.reactions.push({ id: ++state.nextMessage, userId: actor.userId, username: actor.username, emoji: message.emoji, at: now });
        return "save";
      }
      case "reveal_next": {
        if (state.phase !== "results" || state.mode !== "telephone" || !actor.isHost || state.revealChain >= state.chains.length) return "ignore";
        const chain = state.chains[state.revealChain];
        if (state.revealEntry < chain.entries.length) state.revealEntry++;
        else { state.revealChain++; state.revealEntry = 0; }
        return "save";
      }
      case "recommendation_vote": {
        if (state.phase !== "results" || !player || actor.userId.startsWith("bot-")) return "ignore";
        const id = typeof message.id === "string" ? message.id : "";
        const pendingKey = JSON.stringify([actor.userId, id]);
        const pending = state.pendingVotes[pendingKey];
        if (!pending) return "ignore";
        const key = favoredWordKey(pending.category, pending.word);
        const previous = state.voteStatuses[key] ?? { voteCount: 0, votedBy: [], approved: false };
        state.voteStatuses[key] = {
          voteCount: pending.status.voteCount, approved: pending.status.approved,
          votedBy: [...new Set([...previous.votedBy, actor.userId])]
        };
        for (const recommendation of state.recommendations) {
          if (normalize(recommendation.word) !== normalize(pending.word)) continue;
          const otherKey = favoredWordKey(recommendation.category, recommendation.word);
          if (otherKey === key) continue;
          const other = state.voteStatuses[otherKey] ?? { voteCount: 0, votedBy: [], approved: false };
          state.voteStatuses[otherKey] = { ...other, approved: pending.status.approved };
        }
        delete state.pendingVotes[pendingKey];
        return "save";
      }
      case "abort":
      case "exit":
        if (!actor.isHost && !actor.isAdmin) return "ignore";
        if (state.phase === "lobby") return "ignore";
        {
          const { catalog, catalogLoaded, questions } = state;
          const players = activePlayers(state).map(player => ({ ...player, score: 0, correct: 0 }));
          Object.assign(state, createState(), { catalog, catalogLoaded, questions, players });
        }
        return "save";
      default:
        return "ignore";
    }
  },

  openSpots(state, userId) {
    return state.phase === "lobby" && !playerFor(state, userId) && state.players.length < MAX_PLAYERS ? [{ type: "seat" }] : [];
  },
  disconnect() { return false; },
  kick(state, userId) {
    const player = playerFor(state, userId);
    if (!player) return false;
    if (state.phase === "lobby") {
      state.players = state.players.filter(item => item.id !== userId);
      return true;
    }
    player.active = false;
    if (state.phase === "playing" && state.mode === "rounds" && currentDrawer(state)?.id === userId) nextRoundTurn(state, Date.now());
    if (state.phase === "playing" && state.mode === "telephone" && state.drafts[userId]) {
      state.drafts[userId].done = true;
      if (allTelephoneDone(state)) advanceTelephone(state, Date.now());
    }
    return true;
  },
  participants: state => new Set(activePlayers(state).map(player => player.id)),
  tickMs(state) {
    if (state.phase !== "playing") return null;
    const now = Date.now();
    const nextHint = state.mode === "rounds" && state.step === "draw"
      ? hintProgress(state, hintOrder(state).length, now).next : 0;
    const next = [state.deadline, state.persistAt, nextHint].filter(Boolean).sort((a, b) => a - b)[0];
    return next ? Math.max(0, next - now) + 10 : null;
  },
  tick(state) {
    const now = Date.now();
    const advanced = advanceDeadline(state, now);
    const count = state.mode === "rounds" && state.phase === "playing" && state.step === "draw"
      ? hintProgress(state, hintOrder(state).length, now).count : 0;
    const hintChanged = count > (state.hintBroadcastCount ?? 0);
    if (hintChanged) state.hintBroadcastCount = count;
    if (state.persistAt && now >= state.persistAt) { state.persistAt = 0; return "save"; }
    if (advanced) return "save";
    return hintChanged ? "volatile" : "ignore";
  },
  takeResult(state) {
    if (state.phase !== "results" || state.recorded) return null;
    state.recorded = true;
    return { players: state.players.map(player => ({
      userId: player.id, role: state.mode, won: state.mode === "rounds" && rank(state, player) === 1,
      flag: state.mode === "rounds" && rank(state, player) <= 3,
      score: state.mode === "rounds" ? player.score : undefined,
      extra: state.mode === "rounds" ? player.correct : undefined
    })) };
  },
  snapshot(state, viewerId, connected) {
    const viewer = playerFor(state, viewerId);
    const playerIndex = state.players.findIndex(player => player.id === viewerId);
    const drawer = currentDrawer(state);
    const selection = viewer ? state.selections[viewerId] : undefined;
    const question = state.questions[viewerId];
    const selected = state.mode === "rounds" && drawer ? state.selections[drawer.id]?.selected ?? [] : [];
    const guessed = viewer ? state.guesses[viewerId] ?? [] : [];
    const victoryChat = state.phase === "playing" && state.mode === "rounds" && state.step === "draw" &&
      !!viewer && (drawer?.id === viewerId || (selected.length > 0 && guessed.length === selected.length));
    const now = Date.now();
    const hints = state.mode === "rounds" && state.phase === "playing" && state.step === "draw" ? hintOrder(state) : [];
    const revealed = hints.slice(0, hintProgress(state, hints.length, now).count);
    const chain = state.mode === "telephone" && state.phase === "playing" && viewer && playerIndex >= 0 && state.chains.length
      ? state.chains[chainIndex(state, playerIndex)] : null;
    const source = chain && state.stage > 0 ? sourceForChain(chain, state.step === "guess" ? "draw" : "guess") : null;
    const reveal = state.phase === "results" && state.mode === "telephone" && state.revealChain < state.chains.length
      ? state.chains[state.revealChain] : null;
    const messages = state.messages.flatMap(({ hintRecipientId, hintId, ...message }) =>
      hintRecipientId === viewerId && hintId !== undefined
        ? [message, { id: hintId, username: "", text: "You are on letter off!", channel: "hint" as const }]
        : [message]);
    return {
      phase: state.phase, mode: state.mode, blindMode: state.blindMode, step: state.step, rounds: state.rounds,
      drawSeconds: state.drawSeconds, telephoneWords: state.telephoneWords, telephoneDrawSeconds: state.telephoneDrawSeconds,
      telephoneGuessSeconds: state.telephoneGuessSeconds, round: state.round, stage: state.stage,
      deadline: state.deadline, now, error: state.error,
      players: state.players.map(item => ({ ...item, connected: connected.has(item.id) })),
      drawerId: state.mode === "rounds" && state.phase === "playing" ? drawer?.id ?? null : null,
      myQuestion: state.phase === "lobby" && question
        ? { ...question, answer: state.answers[viewerId] ?? "", answered: Object.prototype.hasOwnProperty.call(state.answers, viewerId) } : null,
      selectingPlayerIds: state.phase === "playing" && state.step === "select"
        ? Object.entries(state.selections).filter(([, item]) => item.selected.length < selectionCount(state)).map(([id]) => id) : [],
      selection: state.phase === "playing" && state.step === "select" && selection
        ? selectionView(state, selection) : null,
      prompt: state.phase === "playing" && state.step === "draw" &&
        (state.mode === "rounds" ? drawer?.id === viewerId : state.stage === 0 && !!chain)
        ? state.mode === "rounds" ? prompt(selected) : chain?.prompt ?? null : null,
      hints: state.mode === "rounds" && state.step === "draw" ? selected.map((item, index) => ({
        prefix: index ? item.preSentence : "",
        text: drawer?.id === viewerId || guessed.includes(index) ? item.word : Array.from(item.word, (character, position) =>
          /[\p{L}\p{N}]/u.test(character) && !revealed.some(hint => hint.answer === index && hint.position === position) ? "_" : character
        ).join("")
      })) : [],
      strokes: state.mode === "rounds" && state.step === "draw" ? state.strokes : viewer ? state.drafts[viewerId]?.strokes ?? [] : [],
      drawing: state.phase === "playing" && state.step === "draw"
        ? state.mode === "rounds" ? state.drawing : viewer ? state.drafts[viewerId]?.drawing : undefined : undefined,
      victoryChat, messages: victoryChat
        ? [...messages, ...state.victoryMessages].sort((a, b) => a.id - b.id) : messages,
      reactions: state.reactions.filter(reaction => reaction.at !== undefined && now - reaction.at < 4000),
      reactionOptions: state.phase === "playing" && state.mode === "rounds" && state.step === "draw" ? EMOJI : [],
      telephone: state.mode === "telephone" && state.phase === "playing" && viewer && chain && state.step !== "select"
        ? { source, draft: state.drafts[viewerId], stage: state.stage, total: state.players.length } : null,
      reveal: reveal ? { chain: state.revealChain + 1, total: state.chains.length, ownerId: reveal.ownerId, prompt: reveal.prompt,
        entries: reveal.entries.slice(0, state.revealEntry) } : null,
      revealDone: state.phase === "results" && (state.mode === "rounds" || state.revealChain >= state.chains.length),
      recommendations: state.phase === "results" ? state.recommendations.map(item => {
        const status = state.voteStatuses[favoredWordKey(item.category, item.word)];
        return { ...item, voteCount: status?.voteCount ?? 0, approved: status?.approved ?? false,
          hasVoted: status?.votedBy.includes(viewerId) ?? false };
      }) : []
    };
  }
};

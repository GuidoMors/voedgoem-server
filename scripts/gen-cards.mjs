// Generates the card definitions of the Kin game (action, event, technology, blueprint, faction effect, treaty, ban and activation
// cards) from the rulebook, for both the server and the client. Characters and buildings have their own generators.
// Run after editing a card: node scripts/gen-cards.mjs   (reads the markdown in voedgoem/src/games/kin/rulebook)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseStartingSetup } from "./kin-setup.mjs";
import { CARD_BEHAVIORS, EFFECT_TYPES, PHASES, RESOURCES, TARGET_TYPES, TECHNOLOGY_CATEGORIES, kebabId, validateParameters } from "./kin-rule-schema.mjs";
import { fields as compilerFields, parameters as compilerParameters, plain as compilerPlain, slug as compilerSlug } from "./kin-rule-compiler.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "..", "..", "voedgoem", "src", "games", "kin", "rulebook");
const outputs = [
  join(here, "..", "src", "games", "kin", "cards.data.ts"),
  join(here, "..", "..", "voedgoem", "src", "games", "kin", "cards.data.ts")
];

const KIN_FILES = {
  "12-1-kin-the-ethereal.md": "ethereal",
  "12-2-kin-dynasty-of-hanshu.md": "hanshu",
  "12-3-kin-wanderers.md": "wanderers",
  "12-4-kin-pride-of-lumon.md": "lumon",
  "12-5-kin-beastmen-tribes.md": "beastmen",
  "12-6-kin-archive-ark.md": "ark",
  "12-7-kin-hammers-of-the-ash.md": "hammers",
  "12-8-kin-seven-streams-syndicate.md": "syndicate",
  "12-9-kin-children-of-the-great-tree.md": "tree",
  "12-10-kin-deep-ones.md": "deepones"
};
// Names used in a starting setup that are not a technology of 08-technologies.md.
const TECH_ALIASES = { "election-research": "council-science" };

const slug = compilerSlug;
const read = file => readFileSync(join(source, file), "utf8").replace(/\r/g, "").split("\n");
const plain = compilerPlain;

// Notes that keep their [[links]]: the penalty of a treaty points to its ban card.
const LINKED_NOTE = /^Penalty for breaking:/;

// Splits a file into sections: a heading (level 1 or 2) and the lines under it.
function sections(file) {
  const out = [];
  let current = { level: 0, head: "", body: [], notes: [] };
  // Whole-line "//" comments directly below a heading (or its ">" lines) are the notes of that section; they never count as card text.
  let attached = false;
  for (const raw of read(file)) {
    const whole = /^\s*\/\/\s?(.*)$/.exec(raw);
    if (whole) {
      if (attached && whole[1].trim()) { const note = whole[1].trim(); current.notes.push(LINKED_NOTE.test(note) ? note : plain(note)); current.body.push(`// ${whole[1].trim()}`); }
      continue;
    }
    const line = raw.replace(/(^|[^:])\/\/.*$/, "$1").trimEnd();
    const numbered = /^>\s*(\d+ - .+)$/.exec(line);
    if (numbered) { current.notes.push(plain(numbered[1].trim())); attached = true; continue; }
    const head = /^(#{1,2}) (.*)$/.exec(line);
    attached = !!head || (attached && line.startsWith(">"));
    if (head) {
      out.push(current);
      current = { level: head[1].length, head: head[2].trim(), body: [], notes: [] };
    } else current.body.push(line);
  }
  out.push(current);
  return out;
}

// "> Label: text" lines and "// Label: text" comments. A line without a label continues the previous field; unlabelled ">" lines
// are the short description, and ">>" lines are side notes that are not part of the rules.
const fields = compilerFields;

const tags = head => head.split("|").map(s => s.trim());
const cards = [];
const withNotes = (card, notes) => notes.length > 0 ? { ...card, notes } : card;
const add = card => {
  if (cards.some(other => other.id === card.id)) throw new Error(`Duplicate card id ${card.id}`);
  cards.push(card);
};

const parameters = compilerParameters;

// Tables with a "Technology required" column tell which cards are public at the start of the game.
function startTable(file, nameColumn, techColumn) {
  const table = new Map();
  for (const line of read(file)) {
    if (!line.startsWith("|") || /^\|\s*-/.test(line) || /Technology required/.test(line)) continue;
    const cells = line.split("|").slice(1, -1).map(s => s.trim());
    table.set(slug(cells[nameColumn]), cells[techColumn] === "");
  }
  return table;
}
const startOf = (table, name) => {
  const id = slug(name);
  if (table.has(id)) return table.get(id);
  for (const [key, value] of table) if (key.startsWith(`${id}-`)) return value;
  return false;
};

const eventStart = startTable("03-1-events.md", 0, 1);
for (const { level, head, body, notes } of sections("03-1-events.md")) {
  const [name, tag] = tags(head);
  if (level !== 2 || tag !== "event card") continue;
  const f = fields(body);
  if (f.id) kebabId(f.id, name);
  const id = f.id ? slug(f.id) : slug(name);
  const behavior = f.behavior ? slug(f.behavior) : undefined;
  if (behavior && !CARD_BEHAVIORS.has(behavior)) throw new Error(`${name}: unknown Behavior "${behavior}"`);
  const parsedParameters = parameters(f.parameter ?? f.parameters);
  validateParameters(parsedParameters, name);
  add(withNotes({ id, kind: "event", name, text: f["short description"] ?? "", kin: null, start: startOf(eventStart, name), ...(behavior ? { behavior } : {}), ...(parsedParameters ? { parameters: parsedParameters } : {}) }, notes));
}

const actionStart = startTable("03-2-actions.md", 1, 2);
for (const { level, head, body, notes } of sections("03-2-actions.md")) {
  const [name, tag] = tags(head);
  if (level !== 2 || tag !== "action card") continue;
  const f = fields(body);
  if (!f.phase || !PHASES.has(f.phase)) throw new Error(`${name}: missing or invalid Phase`);
  if (f.id) kebabId(f.id, name);
  const id = f.id ? slug(f.id) : slug(name);
  const behavior = f.behavior ? slug(f.behavior) : id;
  if (!CARD_BEHAVIORS.has(behavior)) throw new Error(`${name}: unknown Behavior "${behavior}"`);
  const parsedParameters = parameters(f.parameter ?? f.parameters);
  validateParameters(parsedParameters, name);
  add(withNotes({ id, kind: "action", name, text: f["short description"] ?? "", kin: null, phase: f.phase.toLowerCase(), start: startOf(actionStart, name), behavior, ...(parsedParameters ? { parameters: parsedParameters } : {}) }, notes));
}

function blueprint(name, tag, f, kin) {
  const shape = tag.split("|")[0];
  const population = f.population === undefined ? null : Number(f.population);
  const armyLimit = f["army limit"] === undefined ? null : Number(f["army limit"]);
  if (population !== null && (!Number.isSafeInteger(population) || population < 0)) throw new Error(`${name}: Population must be a non-negative integer`);
  if (armyLimit !== null && (!Number.isSafeInteger(armyLimit) || armyLimit < 0)) throw new Error(`${name}: Army limit must be a non-negative integer`);
  return {
    id: f.id ? slug(f.id) : slug(name), kind: "blueprint", name, text: "", kin,
    stats: {
      shape: shape.trim(),
      icons: (tag.split("|")[1] ?? "").split(",").map(s => s.trim()).filter(Boolean),
      cost: f["resource cost"] ?? "",
      buildPower: Number.isNaN(Number(f["build power cost"] ?? 0)) ? null : Number(f["build power cost"] ?? 0),
      garrison: Number.isNaN(Number(f.garrison ?? 0)) ? null : Number(f.garrison ?? 0),
      conditions: f["build conditions"] ?? "",
      effects: (f.effects ?? "").trim(),
      population,
      armyLimit,
      production: f.production && f.production !== "none" ? f.production : null
    }
  };
}

for (const { level, head, body, notes } of sections("06-buildings.md")) {
  const [name, type, ...rest] = tags(head);
  if (level !== 2 || type !== "building blueprint") continue;
  add(withNotes({ ...blueprint(name, rest.join("|"), fields(body), null), start: ["village", "city", "worksite", "barracks", "road", "university"].includes(slug(name)) }, notes));
}

const startTechs = {};
const setupSections = {};
for (const [file, kin] of Object.entries(KIN_FILES)) {
  let inEffects = false;
  for (const { level, head, body, notes } of sections(file)) {
    if (level === 1) inEffects = /^Faction Effects/i.test(head);
    if (head === "Starting setup") {
      setupSections[kin] = body;
      const line = body.find(l => /Claim the following technolog/i.test(l));
      const names = line ? line.replace(/^.*technologies?:\s*/i, "").replace(/\.\s*$/, "").split(",") : [];
      startTechs[kin] = names.map(n => slug(n)).map(id => TECH_ALIASES[id] ?? id);
    }
    if (level !== 2) continue;
    const [name, type, ...rest] = tags(head);
    if (type === "building blueprint") {
      add(withNotes({ ...blueprint(name, rest.join("|"), fields(body), kin), start: false }, notes));
      continue;
    }
    if (!inEffects) continue;
    const f = fields(body);
    const kind = type === "action card" || type === "event card" ? type.split(" ")[0] : "passive";
    add(withNotes({
      id: f.id ? slug(f.id) : slug(name), kind: "faction", name, text: f["short description"] ?? "", kin, form: kind,
      core: tags(head).slice(1).some(t => /core/i.test(t)),
      ...(kind === "action" ? { phase: (f.phase ?? "").toLowerCase() } : {})
    }, notes));
  }
}

// Technologies. Their "Cards:" line lists the cards that are claimed with them.
const activationCards = new Map();
// The usual power of an activation card is 1, or 3 for a universal one; other powers are part of the id.
const activationId = (archetype, power) => `activation-${archetype}${power === (archetype === "universal" ? 3 : 1) ? "" : `-${power}`}`;
function parseGrants(text) {
  const direct = [];
  for (const part of plain(text).split(",").map(value => value.trim()).filter(Boolean)) {
    const activation = /^activation-(Discovery|Expansion|Control|Universal)(?::(\d+))?$/i.exec(part);
    if (activation) {
      const archetype = activation[1].toLowerCase();
      const power = Number(activation[2] ?? (archetype === "universal" ? 3 : 1));
      const id = activationId(archetype, power);
      activationCards.set(id, { archetype, power });
      direct.push(id);
      continue;
    }
  }
  if (direct.length) return direct;
  if (/activation card/i.test(text)) {
    const archetype = /(Discovery|Expansion|Control|Universal)/i.exec(plain(text))[1].toLowerCase();
    const power = Number(/power\s*(\d+)/i.exec(plain(text))[1]);
    const id = activationId(archetype, power);
    activationCards.set(id, { archetype, power });
    return [id];
  }
  return plain(text).split(",").map(part => {
    const match = /^\s*(.+?)\s+(?:event card|action card|building blueprint)\.?\s*$/.exec(part);
    if (!match) throw new Error(`Cannot read the cards "${part}"`);
    return slug(match[1]);
  });
}

for (const { level, head, body, notes } of sections("08-technologies.md")) {
  const [name, tag] = tags(head);
  if (level !== 2 || tag !== "technology card") continue;
  const f = fields(body);
  // The description line follows "Gear cost: N" without a label, so it is read as part of that field.
  const [, cost, rest] = /^(\d+)\s*(.*)$/.exec(f["gear cost"] ?? "") ?? [];
  const categoryValue = f.category?.trim() ?? "";
  const category = [...TECHNOLOGY_CATEGORIES].find(value => categoryValue.split(/\s+/)[0] === value);
  const id = f.id ? slug(f.id) : slug(name);
  if (f.id && !/^[a-z][a-z0-9-]*$/.test(f.id)) throw new Error(`${name}: Id must be a kebab-case slug`);
  if (!cost || !Number.isSafeInteger(Number(cost)) || Number(cost) < 0) throw new Error(`${id}: missing or invalid Gear cost`);
  if (!category) throw new Error(`${id}: technology card is missing Category`);
  if (!category || !TECHNOLOGY_CATEGORIES.has(category)) throw new Error(`${id}: unknown technology Category "${category}"`);
  add(withNotes({ id, kind: "technology", name, text: rest || f.effect || "", kin: null, gearCost: Number(cost), category, ...(f.behavior ? { behavior: f.behavior } : {}), grants: f.grants ? parseGrants(f.grants) : f.cards ? parseGrants(f.cards) : /activation card/i.test(rest ?? "") ? parseGrants(rest) : [] }, notes));
}

// The cards each player starts with in a simplified game, instead of characters.
const simplifiedCards = parseGrants(fields(sections("02-setup.md").find(section => section.level === 1)?.body ?? [])["simplified cards"] ?? "");
if (simplifiedCards.length === 0) throw new Error("02-setup.md: missing Simplified cards");

for (const [id, { archetype, power }] of activationCards) {
  const label = archetype[0].toUpperCase() + archetype.slice(1);
  add({ id, kind: "activation", name: `${label} Activation Card`, kin: null, archetype, power, text: `Counts as ${archetype === "expansion" ? "an" : "a"} ${archetype} character of power ${power}: tap it to activate an action card of its archetype.${["control", "universal"].includes(archetype) ? simplifiedCards.includes(id) && id !== "activation-universal" ? " It can also lead a Battle." : " It can only lead a Battle in a simplified game." : ""}` });
}

// Treaties and bans keep their labelled rules.
const LABELS = ["before barter offer", "condition", "effect", "breaking", "penalty for breaking", "extra rules"];
let part = "";
for (const { level, head, body, notes } of sections("09-treaties.md")) {
  if (level === 1) { part = head; continue; }
  const kind = part === "Bans" ? "ban" : "treaty";
  if (level !== 2) continue;
  // Only ">" text is on the card; "//" comments (conditions, breaking, penalties) are notes behind the info icon.
  const f = fields(body.filter(line => !line.startsWith("//")));
  if (kind === "ban") {
    // A ban card only states its effect; any extra rules go behind the info icon.
    const extra = f["extra rules"] ? [`Extra rules: ${plain(f["extra rules"])}`] : [];
    add(withNotes({ id: f.id ? slug(f.id) : slug(head), kind, name: head, text: f.effect ?? f["short description"] ?? "", kin: null }, [...notes, ...extra]));
    continue;
  }
  const lines = LABELS.filter(label => f[label]).map(label => [label[0].toUpperCase() + label.slice(1), plain(f[label])]);
  const text = lines.length === 0 ? f["short description"] ?? "" : "";
  add(withNotes({ id: f.id ? slug(f.id) : slug(head), kind, name: head, text, kin: null, ...(parameters(f.parameter ?? f.parameters) ? { parameters: parameters(f.parameter ?? f.parameters) } : {}), ...(lines.length > 0 ? { lines } : {}) }, notes));
}

const ids = new Set(cards.map(c => c.id));
for (const card of cards) for (const grant of card.grants ?? []) if (!ids.has(grant)) throw new Error(`${card.id} grants unknown card ${grant}`);
for (const [kin, list] of Object.entries(startTechs)) for (const id of list) if (!cards.some(card => card.id === id && card.kind === "technology")) throw new Error(`${kin} starts with unknown technology ${id}`);
const startSetups = {};
for (const [file, kin] of Object.entries(KIN_FILES)) {
  if (!setupSections[kin]) throw new Error(`${file}: missing Starting setup`);
  startSetups[kin] = parseStartingSetup(setupSections[kin], file, cards.filter(card => card.kind === "blueprint"));
}

for (const [file, chapter] of [["11-2-0-commonwealth.md", "commonwealth"], ["11-3-kingdom.md", "kingdom"], ["11-4-empire.md", "empire"]]) {
  for (const { level, head, body, notes } of sections(file)) {
    const [name, tag, ...rest] = tags(head);
    if (level !== 2) continue;
    const f = fields(body);
    if (tag === "building blueprint") {
      add(withNotes({ ...blueprint(name, rest.join("|"), f, null), chapter, start: false }, notes));
      continue;
    }
    if (!["action card", "event card", "effect card"].includes(tag)) continue;
    const parsedParameters = parameters(f.parameter ?? f.parameters);
    validateParameters(parsedParameters, name);
    add(withNotes({
      id: f.id ? slug(f.id) : slug(name), kind: tag === "effect card" ? "chapter" : tag.split(" ")[0],
      name, text: f["short description"] ?? "", kin: null, chapter,
      ...(f.phase ? { phase: f.phase.toLowerCase() } : {}),
      ...(tag === "effect card" ? { form: "passive" } : {}),
      ...(parsedParameters ? { parameters: parsedParameters } : {})
    }, [...notes, ...Object.entries(f).filter(([label]) => !["short description", "id", "parameter", "parameters"].includes(label)).map(([label, text]) => `${label}: ${plain(text)}`)]));
  }
}

const commonwealthLaws = sections("11-2-1-commonwealth-laws.md").filter(section => section.level === 2).map(({ head, body }) => {
  const name = tags(head)[0];
  const f = fields(body);
  const text = f["short description"] ?? body.filter(line => line.startsWith(">")).map(line => line.replace(/^>\s*/, "")).join(" ");
  const action = f["reward action"] ? slug(f["reward action"]) : null;
  const amount = f["reward amount"] ? Number(f["reward amount"]) : 1;
  const resource = f["reward resource"] ? plain(f["reward resource"]).toLowerCase() : "gold";
  if (!action) throw new Error(`${name}: Commonwealth law is missing Reward action`);
  if (!Number.isSafeInteger(amount) || amount < 1) throw new Error(`${name}: Reward amount must be a positive integer`);
  if (resource !== "gold") throw new Error(`${name}: unsupported Reward resource "${resource}"`);
  return { id: f.id ? slug(f.id) : slug(name), name, text, forbids: [], rewards: [action], rewardAmount: amount, rewardResource: resource };
});

const baseLaws = sections("25-laws.md").filter(section => section.level === 2).map(({ head, body }) => {
  const name = tags(head)[0];
  const f = fields(body);
  const forbidden = (f["forbidden actions"] ?? f["forbidden action"] ?? "").split(",").map(value => slug(value)).filter(Boolean);
  if (forbidden.length === 0) throw new Error(`${name}: law card is missing Forbidden action(s)`);
  const technology = f.technology && f.technology !== "none" ? slug(f.technology) : null;
  return { id: f.id ? slug(f.id) : slug(name), name, text: f["short description"] ?? "", forbids: forbidden, technology };
});

const setupFields = fields(sections("02-setup.md").find(section => section.level === 1)?.body ?? []);
const setupParameters = parameters([
  ["rows", setupFields.rows],
  ["columns", setupFields.columns],
  ["rivers", setupFields.rivers],
  ["land-per-terrain", setupFields["land per terrain"]],
  ["last-terrain-per-type", setupFields["last terrain per type"]]
].filter(([, value]) => value !== undefined).map(([key, value]) => `${key}=${value}`).join(","));
const dawnFields = fields(sections("11-1-new-dawn.md").find(section => section.level === 1)?.body ?? []);
const dawnParameters = parameters(Object.entries({
  "areas-needed": dawnFields["areas needed"]
}).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}=${value}`).join(","));
const combatFields = fields(sections("07-combat.md").find(section => /^Dice$/i.test(section.head))?.body ?? []);
const faceCatalog = {};
for (const [name, value] of [
  ["strategic", combatFields["strategic faces"]],
  ["aggressive", combatFields["aggressive faces"]],
  ["ambush", combatFields["ambush faces"]],
  ["defensive", combatFields["defensive faces"]]
]) {
  if (!value) throw new Error(`07-combat.md: missing ${name[0].toUpperCase() + name.slice(1)} faces`);
  faceCatalog[name] = value.split(",").map(face => face.trim());
  if (faceCatalog[name].length !== 6) throw new Error(`07-combat.md: ${name} must define exactly six faces`);
}
const commonwealthFields = fields(sections("11-2-0-commonwealth.md").find(section => section.level === 1)?.body ?? []);
const commonwealthParameters = parameters(commonwealthFields.parameters);
const explorationFields = fields(sections("11-5-exploration.md").find(section => section.level === 1)?.body ?? []);
const explorationParameters = parameters(explorationFields.parameters);
const empireFields = fields(sections("11-4-empire.md").find(section => section.level === 1)?.body ?? []);
const empireParameters = parameters(empireFields.parameters);
validateParameters(empireParameters, "11-4-empire.md");
const KIN_RULES = {
  setup: setupParameters ?? { rows: 14, columns: 20, rivers: 6, "land-per-terrain": 12, "last-terrain-per-type": 4 },
  newDawn: dawnParameters ?? { "areas-needed": 4 },
  combat: {
    faces: faceCatalog,
    unlock: {
      aggressive: combatFields["aggressive unlock"] ? slug(combatFields["aggressive unlock"]) : "aggresive-combat",
      ambush: combatFields["ambush unlock"] ? slug(combatFields["ambush unlock"]) : "ambush-combat",
      defensive: combatFields["defensive unlock"] ? slug(combatFields["defensive unlock"]) : "defensive-combat"
    }
  },
  commonwealth: commonwealthParameters ?? { "start-step": 1, "start-value": 1, steps: 10, "maximum-value": 20 },
  exploration: explorationParameters ?? { "additional-ruins": 9 },
  empire: empireParameters ?? { "villages-per-player": 1, "emperor-villages": 3, "army-strength": 4 }
};

const body = `// Generated by voedgoem-server/scripts/gen-cards.mjs from the rulebook. Do not edit by hand.
export type CardKind = "action" | "event" | "technology" | "blueprint" | "faction" | "treaty" | "ban" | "activation" | "chapter";
export type CardPhase = "discovery" | "expansion" | "control";
export type CardArchetype = "discovery" | "expansion" | "control" | "universal";

export interface CardDef {
  id: string;
  kind: CardKind;
  name: string;
  // Stable machine-readable behavior key or technology category.
  category?: "Construction" | "Science" | "Combat" | "Active" | "Movement" | "Diplomacy" | "Steampower";
  behavior?: string;
  // Declarative numeric and enum parameters read from Markdown.
  parameters?: Record<string, string | number | boolean>;
  // The short description or ruletext shown on the card.
  text: string;
  // Kin id for a faction effect or faction building, or null.
  kin: string | null;
  chapter?: string;
  // Action cards, and faction effects that are action cards: the phase they are activated in.
  phase?: CardPhase;
  // Public cards that begin on the building board or the phase board.
  start?: boolean;
  // Faction effects: a passive ability, or an action or event card.
  form?: "passive" | "action" | "event";
  core?: boolean;
  gearCost?: number;
  // Extra information from the rulebook comments, shown behind the info icon.
  notes?: string[];
  // Cards claimed together with a technology.
  grants?: string[];
  archetype?: CardArchetype;
  power?: number;
  stats?: { shape: string; icons: string[]; cost: string; buildPower: number | null; garrison: number | null; conditions: string; effects: string; population: number | null; armyLimit: number | null; production: string | null };
  // Treaties and bans: the labelled rules.
  lines?: [string, string][];
}

export const CARDS: readonly CardDef[] = ${JSON.stringify(cards, null, 2)};

export const COMMONWEALTH_LAWS: readonly { id: string; name: string; text: string; forbids: string[]; rewards: string[]; rewardAmount: number; rewardResource: string }[] = ${JSON.stringify(commonwealthLaws, null, 2)};

export const BASE_LAWS: readonly { id: string; name: string; text: string; forbids: string[]; technology: string | null }[] = ${JSON.stringify(baseLaws, null, 2)};

export const KIN_RULES = ${JSON.stringify(KIN_RULES, null, 2)};

// Kin id -> technologies claimed in the starting setup.
// What each player gets instead of characters in a simplified game.
export const SIMPLIFIED_CARDS: readonly string[] = ${JSON.stringify(simplifiedCards)};

export const START_TECHS: Record<string, string[]> = ${JSON.stringify(startTechs, null, 2)};

export type SetupTerrain = "ocean" | "mountain" | "forest" | "farmland" | "plains" | "snow" | "desert";
export interface StartingBuilding {
  step: string;
  building: string;
  location: string;
  terrain: SetupTerrain[];
  adjacentTerrain: SetupTerrain[];
  river: boolean;
  minDistance: number;
  roadTo: string | null;
  roadLength: number;
  dedication: boolean;
  placement: "choose" | "automatic";
}
export interface StartingSetup {
  buildings: StartingBuilding[];
  armies: { count: number; strength: number; location: string }[];
  otherFactionTreaties: boolean;
}
export const START_SETUPS: Record<string, StartingSetup> = ${JSON.stringify(startSetups, null, 2)};

export const cardById = (id: string) => CARDS.find(card => card.id === id);
`;
for (const out of outputs) writeFileSync(out, body);
const count = Object.groupBy ? Object.entries(Object.groupBy(cards, c => c.kind)).map(([k, v]) => `${v.length} ${k}`).join(", ") : String(cards.length);
console.log(`${cards.length} cards written (${count}).`);

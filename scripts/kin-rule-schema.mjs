export const PHASES = new Set(["Discovery", "Expansion", "Control"]);
export const ARCHETYPES = new Set(["Discovery", "Expansion", "Control", "Universal"]);
export const TECHNOLOGY_CATEGORIES = new Set([
  "Construction", "Science", "Combat", "Active", "Movement", "Diplomacy", "Steampower"
]);
export const RESOURCES = new Set([
  "gold", "lumber", "stone", "food", "gear", "mana", "relic", "tradegood",
  "influence", "virtue", "authority"
]);

export const CARD_BEHAVIORS = new Set([
  "move", "research", "publicize", "barter", "dissolve", "build", "deploy",
  "demolish", "reclaim", "revoke", "battle", "recruit", "reinforce", "harvest",
  "explore", "embark", "seasons-change", "attrition", "archeology", "council",
  "taxation", "oppose", "overthrow", "commonwealth-donation", "tactician",
  "lapsed-treaties", "chosen-thrall", "whispered-gifts", "calculators",
  "mass-harvest", "rebel", "iron-grip", "royal-enact",
  "unify", "surpress"
]);

export const TACTIC_BEHAVIORS = new Set([
  "diplomatic-maneuvering", "alchemical-plague", "blackmail", "graphiscope",
  "shoulders-of-giants", "great-archeologist", "reconnaissance", "bank-heist",
  "feigned-allegiance", "trojan-trade", "counterattack", "retaliation"
]);

export const TARGET_TYPES = new Set([
  "none", "any-treaty", "untapped-character", "enemy-army", "technology-in-court",
  "own-army", "own-building", "enemy-building", "ruins", "basic-resource"
]);

export const EFFECT_TYPES = new Set([
  "dissolve-treaty", "tap-character", "disband-army", "activation-card",
  "publicize-technology", "choose-explore-result", "publicize-technologies",
  "take-gold", "gain-faction-treaty", "tap-all-character-cards",
  "reduce-attacking-strength", "reverse-card-effect"
]);

export const CHARACTER_BEHAVIORS = new Set([
  "ether-trading", "marching-orders", "passive-learning", "mad-science",
  "cowardly", "high-alchemy", "webbings", "stonemasonry", "traveller",
  "dogs-of-war", "reinforcer", "infiltrate", "greed-of-horus", "smite",
  "grand-observance", "quantum-collapse", "foresight", "drunken-conscription",
  "mana-affluent", "tradegoods", "yuguan", "birchawe"
]);

export function kebabId(value, label) {
  if (!/^[a-z][a-z0-9-]*$/.test(value)) throw new Error(`${label}: Id must be a kebab-case slug`);
  return value;
}

export function parseInteger(value, label, minimum = 0) {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < minimum) {
    throw new Error(`${label} must be an integer >= ${minimum}, got "${value}"`);
  }
  return Number(value);
}

export function validateParameters(parameters, label) {
  if (!parameters) return;
  for (const [key, value] of Object.entries(parameters)) {
    if (!/^[a-z][a-z0-9-]*$/.test(key)) throw new Error(`${label}: invalid parameter name "${key}"`);
    if (typeof value === "number" && (!Number.isSafeInteger(value) || value < 0)) {
      throw new Error(`${label}: parameter "${key}" must be a non-negative safe integer`);
    }
  }
}

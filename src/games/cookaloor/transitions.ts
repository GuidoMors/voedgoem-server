import { COOKALOOR_INGREDIENTS, COOKALOOR_TOOLS, COOKALOOR_TRANSITIONS } from "./data.generated";

interface Contents {
  ingredients: string[];
  tool: string | null;
}

const ingredientNames: Record<string, { name: string }> = COOKALOOR_INGREDIENTS;
const toolNames: Record<string, { name: string }> = COOKALOOR_TOOLS;

export function applyTransition(stack: Contents, action: string): boolean {
  const names = stack.ingredients.map(id => ingredientNames[id]?.name ?? id);
  for (const rule of COOKALOOR_TRANSITIONS) {
    if (rule.action !== action || (rule.tool !== "*" && rule.tool !== (stack.tool ? toolNames[stack.tool]?.name : "none"))) continue;
    const input: string[] = Array.isArray(rule.input) ? rule.input : [rule.input];
    const pattern = input.filter(name => name !== "*");
    const wildcard = input.includes("*");
    if ((!wildcard && pattern.length !== names.length) || pattern.length > names.length) continue;
    let matched: number[] = [];
    if (rule.ordered) {
      const start = names.findIndex((_, index) => pattern.every((name, offset) => names[index + offset] === name));
      if (pattern.length && start < 0) continue;
      matched = pattern.map((_, offset) => Math.max(0, start) + offset);
    } else {
      for (const name of pattern) {
        const index = names.findIndex((candidate, i) => candidate === name && !matched.includes(i));
        if (index < 0) break;
        matched.push(index);
      }
      if (matched.length !== pattern.length) continue;
    }
    if (rule.output !== "*") {
      const output: string[] = Array.isArray(rule.output) ? rule.output : [rule.output];
      const replacement = output.filter(name => name !== "*");
      if (output.includes("*")) {
        const start = matched.length ? Math.min(...matched) : 0;
        const remaining = stack.ingredients.filter((_, index) => !matched.includes(index));
        const insertion = stack.ingredients.slice(0, start).filter((_, index) => !matched.includes(index)).length;
        stack.ingredients = [...remaining.slice(0, insertion), ...replacement, ...remaining.slice(insertion)];
      } else {
        stack.ingredients = [...replacement];
      }
    }
    if (rule.tool_output !== "*") stack.tool = rule.tool_output === "none" ? null : rule.tool_output;
    return true;
  }
  return false;
}

export function applyCombinations(stack: Contents): boolean {
  const seen = new Set<string>();
  let changed = false;
  while (true) {
    const before = JSON.stringify([stack.ingredients, stack.tool]);
    if (seen.has(before)) throw new Error("Cookaloor combine transitions contain a cycle.");
    seen.add(before);
    if (!applyTransition(stack, "combine")) return changed;
    if (JSON.stringify([stack.ingredients, stack.tool]) === before) return changed;
    changed = true;
  }
}

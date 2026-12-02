export function slug(value) {
  return value.toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function plain(value) {
  return value
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, label) => label ?? target)
    .replace(/\*\*/g, "")
    .trim();
}

export function fields(body) {
  const found = {};
  const plainLines = [];
  let last = null;
  for (const raw of body) {
    if (raw.startsWith(">>")) {
      last = null;
      continue;
    }
    const isNote = raw.startsWith("//");
    const line = raw.replace(/^(>|\/\/)\s?/, "").trim();
    if (!line) {
      last = null;
      continue;
    }
    const match = /^([A-Za-z][A-Za-z']*(?: [A-Za-z']+){0,3}):\s*(.*)$/.exec(line);
    if (match) {
      last = match[1].toLowerCase();
      found[last] = found[last] ? `${found[last]} ${match[2]}` : match[2];
    } else if (isNote) {
      last = null;
    } else if (last) {
      found[last] += `${line.startsWith("- ") ? "\n" : " "}${line}`;
    } else if (!isNote && raw.startsWith(">")) {
      plainLines.push(line);
    }
  }
  if (plainLines.length > 0 && !found["short description"]) {
    found["short description"] = plainLines.join("\n");
  }
  return found;
}

export function parameters(text) {
  if (!text) return undefined;
  const result = {};
  for (const entry of String(text).split(",").map(value => value.trim()).filter(Boolean)) {
    const match = /^([a-z][a-z0-9-]*)\s*=\s*(.+)$/.exec(entry);
    if (!match) throw new Error(`Invalid Parameter "${entry}"`);
    const key = match[1];
    const raw = match[2].trim();
    if (/^-?\d+$/.test(raw)) result[key] = Number(raw);
    else if (raw === "true" || raw === "false") result[key] = raw === "true";
    else result[key] = plain(raw);
  }
  return Object.keys(result).length ? result : undefined;
}

export function integer(value, label, minimum = 0) {
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < minimum) {
    throw new Error(`${label} must be an integer >= ${minimum}, got "${value}"`);
  }
  return Number(value);
}


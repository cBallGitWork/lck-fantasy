// A season file's JSON as data/<region>/ writes it by hand: any object or array that fits on a line
// is on one, so each price, gameweek and setting reads as a row.
const WIDTH = 160;

/** `value` as JSON, two spaces an indent, each part on one line where it fits in `WIDTH`. */
export function seasonJson(value) {
  return `${render(value, "")}\n`;
}

function inline(value) {
  if (Array.isArray(value)) return `[${value.map(inline).join(", ")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value);
    return entries.length === 0 ? "{}" : `{ ${entries.map(([k, v]) => `${JSON.stringify(k)}: ${inline(v)}`).join(", ")} }`;
  }
  return JSON.stringify(value);
}

function render(value, indent, label = "") {
  const one = inline(value);
  if (value === null || typeof value !== "object" || (indent !== "" && indent.length + label.length + one.length <= WIDTH)) return one;
  const inner = `${indent}  `;
  if (Array.isArray(value)) return `[\n${value.map((v) => `${inner}${render(v, inner)}`).join(",\n")}\n${indent}]`;
  const lines = Object.entries(value).map(([k, v]) => `${inner}${JSON.stringify(k)}: ${render(v, inner, `${JSON.stringify(k)}: `)}`);
  return `{\n${lines.join(",\n")}\n${indent}}`;
}

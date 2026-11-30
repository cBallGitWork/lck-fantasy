import { readFileSync } from "node:fs";
import { join } from "node:path";

/** A stylesheet's text, by its path from the test's folder (`import.meta.dirname`). */
export const cssFile = (dir: string, path: string) => readFileSync(join(dir, path), "utf8");

/** The declarations of the rule written for exactly `selector` in `css`, or "" when there is none. */
export function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.match(new RegExp(`(?:^|\\n|\\})\\s*${escaped} \\{([^}]*)\\}`))?.[1] ?? "";
}

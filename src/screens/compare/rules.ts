// Compare's rules, as the picture and spec/12 (Compare) set them, kept apart from the drawing so the tests read them.

import { ROLE_KEYS, type PersonRole } from "../../rift";
import type { SearchRow } from "./fixtures";

/** Which side holds the higher number; none when they are level or either has none yet. Higher is better for Season, Form and line points. */
export type Side = "left" | "right" | null;

export function better(left: number | null, right: number | null): Side {
  if (left === null || right === null || left === right) return null;
  return left > right ? "left" : "right";
}

/** Who can face the first player: never himself, and a coach only against a coach (spec/12, Compare). */
export const canFace = (first: { id: string; role: PersonRole }, second: { id: string; role: PersonRole }) =>
  second.id !== first.id && (second.role === "coach") === (first.role === "coach");

interface SearchGroup {
  role: PersonRole;
  rows: SearchRow[];
}

/**
 * The second player's search: never the first player; a coach only against a coach. His role is
 * listed first, best season first; the other roles show once asked for (`wide`) or once a name is typed.
 */
export function searchGroups(rows: readonly SearchRow[], first: { id: string; role: PersonRole }, query: string, wide: boolean): SearchGroup[] {
  const roles: PersonRole[] = first.role === "coach" ? ["coach"] : [first.role, ...ROLE_KEYS.filter((r) => r !== first.role)];
  const typed = query.trim().toLowerCase();
  const shown = typed || wide ? roles : roles.slice(0, 1);
  return shown
    .map((role) => ({
      role,
      rows: rows
        .filter((r) => r.role === role && r.id !== first.id && r.name.toLowerCase().includes(typed))
        .sort((x, y) => (y.points ?? Number.NEGATIVE_INFINITY) - (x.points ?? Number.NEGATIVE_INFINITY) || 0),
    }))
    .filter((g) => g.rows.length > 0);
}

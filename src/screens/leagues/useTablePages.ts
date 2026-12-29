import { useState } from "react";
import { ownOf } from "../../parts";
import { FIRST_PAGE } from "./types";

/** A table's page asked of the server: its number, and for page 1 whether it comes whole, not cut round your row (#1211). */
export interface AskedPage {
  page: number;
  whole: boolean;
}

const OPENING: AskedPage = { page: FIRST_PAGE, whole: false };

/**
 * The page of each league's table that is open, kept per league, so coming back to one finds it where it was. A page key
 * or Find me turns to a page, page 1 cut round your row as ever; page 1's `⋯` opens it whole, and while the maker is
 * `removing` a manager it comes whole, so every row on it has its Remove key. `fit` takes the table's pages once it has
 * come, and where the page asked is past its last, as after the only manager on it is removed, asks for the last (#1211).
 */
export function useTablePages(leagueId: string | undefined, removing: boolean) {
  const [pages, setPages] = useState<Record<string, AskedPage>>({});
  const kept = (leagueId === undefined ? undefined : ownOf(pages, leagueId)) ?? OPENING;
  const ask = (id: string | undefined, next: AskedPage) => {
    if (id !== undefined) setPages({ ...pages, [id]: next });
  };
  return {
    asked: { page: kept.page, whole: kept.whole || removing },
    turn: (page: number) => ask(leagueId, { page, whole: false }),
    openWhole: () => ask(leagueId, { page: FIRST_PAGE, whole: true }),
    /** Another league, or this one on another tab or group, opens on page 1. */
    reset: (id: string) => ask(id, OPENING),
    fit: (last: number) => {
      if (kept.page > last) ask(leagueId, { ...kept, page: last });
    },
  };
}

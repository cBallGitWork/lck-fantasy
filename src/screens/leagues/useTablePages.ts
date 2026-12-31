import { useState } from "react";
import { ownOf } from "../../parts";
import { FIRST_PAGE } from "./types";

/**
 * The page of each league's table that is open, kept per league, so coming back to one finds it where it was. `fit` takes
 * the table's pages once it has come, and where the page asked is past its last, as after the only manager on it is
 * removed, asks for the last (#1211).
 */
export function useTablePages(leagueId: string | undefined) {
  const [pages, setPages] = useState<Record<string, number>>({});
  const page = (leagueId === undefined ? undefined : ownOf(pages, leagueId)) ?? FIRST_PAGE;
  const ask = (id: string | undefined, next: number) => {
    if (id !== undefined) setPages({ ...pages, [id]: next });
  };
  return {
    page,
    turn: (next: number) => ask(leagueId, next),
    /** Another league, or this one on another tab or group, opens on page 1. */
    reset: (id: string) => ask(id, FIRST_PAGE),
    fit: (last: number) => {
      if (page > last) ask(leagueId, last);
    },
  };
}

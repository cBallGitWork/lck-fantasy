import { useParams } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Backdrop, ordinal, PageFrame } from "../../parts";
import { PATHS } from "../../paths";
import "./leagues.css";
import { WORDS } from "./words";

/** The league open in the main column, as the head names it: its name, and your rank in it where you have one. */
export interface OpenLeague {
  name: string;
  rank: number | null;
}

/**
 * The page (approved/leagues/, What binds 1, 2 and 15): the head, `Leagues` at the left and, on the region's backdrop
 * at the right, the open league's name and your rank in it as the head's figure; under the head's rule the open
 * league's table, and your leagues in the side column behind a thin rule. On a narrow window your leagues come first.
 */
export function LeaguesPage({ account, list, open, children }: { account: string | null; list: ReactNode; open?: OpenLeague; children: ReactNode }) {
  // One league by its address, as a manager's page opens it; the menu's own Leagues has no way back to give.
  const { leagueId } = useParams({ strict: false });
  return (
    <PageFrame screen="leagues" behind={leagueId === undefined ? undefined : { to: PATHS.leagues }} active="leagues" account={account}>
      <header className="leagues__head">
        <h1 className="leagues__title">{WORDS.title}</h1>
        {open && (
          <div className="leagues__scene">
            <Backdrop className="leagues__backdrop" />
            <b className="leagues__open-name">
              <bdi>{open.name}</bdi>
            </b>
            {open.rank !== null && (
              <b className="leagues__figure display-face num">
                <span className="unseen">{WORDS.rank} </span>
                {ordinal(open.rank)}
              </b>
            )}
          </div>
        )}
      </header>
      <div className="leagues">
        <div className="leagues__main">{children}</div>
        <aside className="leagues__side">{list}</aside>
      </div>
    </PageFrame>
  );
}

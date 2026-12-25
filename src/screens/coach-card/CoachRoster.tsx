import { playerId } from "../../fixtures/week3";
import { GoLink, money, pct, PlayerName, pointsOf, Table, Yours } from "../../parts";
import { cardGo } from "../../paths";
import { ROLE_NAME, RoleIcon } from "../../rift";
import type { RosterRow } from "./types";
import { WORDS } from "./words";

/** Roster (approved/coach-card/, What binds 6): the team's players in role order, each name opening his card; yours on the lifted ground with the left bar. */
export function CoachRoster({ team, rows }: { team: string; rows: RosterRow[] }) {
  return (
    <Table<RosterRow>
      own="full-card__table coach-card__roster"
      label={WORDS.roster}
      rows={rows}
      rowKey={(r) => r.name}
      rowClass={(r) => (r.mine ? "coach-card__mine" : undefined)}
      columns={[
        {
          key: "player",
          head: WORDS.player,
          cell: (r) => (
            <span className="coach-card__player">
              <span className="coach-card__role">
                <RoleIcon role={r.role} /> <span className="coach-card__role-name">{ROLE_NAME[r.role]}</span>
              </span>
              <GoLink go={cardGo(playerId(r.name), false)} className="coach-card__name hover-line">
                <PlayerName team={team} name={r.name} phoneSmall className="coach-card__player-name" />
              </GoLink>
              {r.mine && <Yours />}
            </span>
          ),
        },
        { key: "price", head: WORDS.price, figure: true, headClass: "full-card__col-aside", cell: (r) => money(r.priceM) },
        { key: "owned", head: WORDS.owned, figure: true, headClass: "coach-card__col-owned", cell: (r) => pct(r.ownedPct) },
        { key: "points", head: WORDS.pts, figure: true, className: "full-card__pts coach-card__season", headClass: "coach-card__col-pts", cell: (r) => pointsOf(r.points) },
      ]}
    />
  );
}

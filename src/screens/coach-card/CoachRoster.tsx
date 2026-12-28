import { GoLink, money, orNone, pct, PlayerName, pointsOrNone, Table, Yours } from "../../parts";
import { cardGo } from "../../paths";
import { ROLE_NAME, RoleIcon } from "../../rift";
import type { RosterRow } from "./types";
import { WORDS } from "./words";

/** Roster (approved/coach-card/, What binds 6): the team's players in role order, each name opening his card; yours on the lifted ground with the left bar. */
export function CoachRoster({ team, rows }: { team: string; rows: RosterRow[] }) {
  return (
    <Table<RosterRow>
      own="full-card__table full-card__table--strip coach-card__roster"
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
              <GoLink go={cardGo(r.id, false)} className="coach-card__name hover-line">
                <PlayerName team={team} id={r.id} name={r.name} phoneSmall className="coach-card__player-name" />
              </GoLink>
              {r.mine && <Yours />}
            </span>
          ),
        },
        { key: "price", head: WORDS.price, figure: true, headClass: "full-card__col-aside", cell: (r) => money(r.priceM) },
        { key: "owned", head: WORDS.owned, figure: true, headClass: "coach-card__col-owned", cell: (r) => orNone(r.ownedPct, pct) },
        { key: "points", head: WORDS.pts, figure: true, className: "full-card__pts coach-card__season", headClass: "coach-card__col-pts", cell: (r) => pointsOrNone(r.points) },
      ]}
    />
  );
}

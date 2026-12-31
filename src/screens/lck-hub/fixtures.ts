// The LCK hub picture's made-up data (docs/design/approved/lck-hub/hub.html), at the preview's moment
// (src/fixtures/weeks.ts, NOW): Week 3's Saturday, T1 v DK live. Records, sets and form are the
// series played so far. Rosters are 2026's, a
// placeholder; the academy and its prices are made up. No news source is picked, so there are no
// headlines and the News column hides (Craig, 28 Dec 2026). Your starters are Home's Week 4 lineup.

import { ROSTERS, T1_PRICES_M } from "../../fixtures/rosters";
import { WEEK3_STANDINGS, type Standing } from "../../fixtures/standings";
import { BEST_OF, COMPETITION_TITLE, MY_PLAYERS, playerId, WEEK3_SERIES_AT_POINTS, WEEK4_DEADLINE, WEEK4_SERIES, type Series, type TeamCode } from "../../fixtures/week3";
import { mToWon } from "../../parts";
import { PERSON_ROLES } from "../../rift";
import { HOME_IDLE } from "../home/fixtures";
import type { HubStarter, LckHubData, Roster, RosterMember, StandingsRow, TeamRosters } from "./types";

/** A standing as the table draws it: its last five as results. */
const row = ({ last5, ...rest }: Standing): StandingsRow => ({ ...rest, last5: [...last5].map((r) => (r === "W" ? "W" : "L")) });

/** A roster in role order, Top to Support then the coach: game name, and price in m where set. */
const roster = (name: string, league: string, people: readonly string[], pricesM?: readonly number[]): Roster => ({
  name,
  league,
  members: people.map((game, i): RosterMember => {
    const money = pricesM?.[i];
    return { id: playerId(game), name: game, role: PERSON_ROLES[i] ?? "coach", mine: MY_PLAYERS.has(game), ...(money === undefined ? {} : { priceWon: mToWon(money) }) };
  }),
});

const LCK = "LCK";
const LCK_CL = "LCK CL";

const lck = (team: TeamCode, pricesM?: readonly number[]): TeamRosters => ({ team, lck: roster(team, LCK, ROSTERS[team], pricesM) });

/** Academy players are in the pool like FPL's reserves, at cheap-pick prices; there is no academy coach. */
const T1_ACADEMY_PRICES = [5.0, 5.0, 5.5, 5.0, 5.0];

const WEEK3_DATES = "13–17 Jan";

/** The week Home's lineup is for, as Fixtures names it. */
const LINEUP_WEEK = "Week 4";

/** Home's starters as a series marks them: each one's role, the Captain, and his news on the day it holds for. */
const STARTERS: HubStarter[] = HOME_IDLE.lineup.map((p) => {
  const doubt = HOME_IDLE.deadline?.doubts.find((d) => d.name === p.name);
  return { team: p.team, name: p.name, role: p.plays ?? p.slot, ...(p.mark === "C" && { captain: true }), ...(doubt && { news: { flag: doubt.flag, day: doubt.note } }) };
});

/** A series over at the preview's moment: a result; the live one and those to come are fixtures. */
const isOver = (s: Series) => s.state === "final" || s.state === "notFinal";

export const LCK_HUB: LckHubData = {
  title: COMPETITION_TITLE,
  deadline: WEEK4_DEADLINE,
  nextDeadline: null,
  openStage: 0,
  stages: [
    {
      name: "Groups",
      fixtures: [
        { week: 3, label: "Week 3", dates: WEEK3_DATES, bestOf: BEST_OF, series: WEEK3_SERIES_AT_POINTS.filter((s) => !isOver(s)) },
        { week: 4, label: LINEUP_WEEK, dates: "20–24 Jan", bestOf: BEST_OF, series: WEEK4_SERIES },
      ],
      results: [{ week: 3, label: "Week 3", dates: WEEK3_DATES, bestOf: BEST_OF, series: WEEK3_SERIES_AT_POINTS.filter(isOver) }],
      thisWeek: 0,
      openResults: 0,
      groups: WEEK3_STANDINGS.map((g) => ({ ...g, rows: g.rows.map(row) })),
      records: Object.fromEntries(WEEK3_STANDINGS.flatMap((g) => g.rows.map(({ team, won, lost }) => [team, [won, lost]]))),
    },
    { name: "Play-In", fixtures: [], results: [], thisWeek: 0, openResults: 0, starts: "Wed 10 Mar", groups: [], records: {} },
    { name: "Playoffs", fixtures: [], results: [], thisWeek: 0, openResults: 0, starts: "Wed 24 Mar", groups: [], records: {} },
  ],
  teams: [
    {
      ...lck("T1", T1_PRICES_M),
      academy: roster(
        "T1 Esports Academy",
        LCK_CL,
        ["Haru", "Sejin", "Dowon", "Minjae", "Yunho"],
        T1_ACADEMY_PRICES,
      ),
    },
    lck("GEN"),
    lck("HLE"),
    lck("DK"),
    lck("KT"),
    lck("DNS"),
    lck("NS"),
    lck("KRX"),
    lck("BRO"),
    lck("BFX"),
  ],
  news: null,
  yours: { stage: 0, week: LINEUP_WEEK, starters: STARTERS },
};

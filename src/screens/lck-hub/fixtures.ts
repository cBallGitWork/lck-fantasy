// The LCK hub picture's made-up data (docs/design/approved/lck-hub/hub.html), at the preview's moment
// (src/fixtures/weeks.ts, NOW): Week 3's Saturday, T1 v DK live. Records, sets and form are the
// series played so far. Rosters are 2026's, a
// placeholder; the academy and its prices are made up. Headlines are made up and link to Sheep
// Esports' front page until #116 brings its LCK tag page. Your starters are Home's Week 4 lineup.

import { ROSTERS, T1_PRICES_M } from "../../fixtures/rosters";
import { WEEK3_STANDINGS, type Standing } from "../../fixtures/standings";
import { BEST_OF, COMPETITION_TITLE, playerId, WEEK3_SERIES_AT_POINTS, WEEK4_DEADLINE, WEEK4_SERIES, type Series, type TeamCode } from "../../fixtures/week3";
import { mToWon } from "../../parts";
import { PERSON_ROLES } from "../../rift";
import { HOME_IDLE } from "../home/fixtures";
import type { HubStarter, LckHubData, Roster, RosterMember, StandingsRow, TeamRosters } from "./types";

/** A standing as the table draws it: its last five as results. */
const row = ({ last5, ...rest }: Standing): StandingsRow => ({ ...rest, last5: [...last5].map((r) => (r === "W" ? "W" : "L")) });

/** A roster in role order, Top to Support then the coach: game name, hangul, and price in m where set. */
const roster = (name: string, league: string, people: readonly (readonly [string, string])[], pricesM?: readonly number[]): Roster => ({
  name,
  league,
  members: people.map(([game, hangul], i): RosterMember => {
    const money = pricesM?.[i];
    return { id: playerId(game), name: game, hangul, role: PERSON_ROLES[i] ?? "coach", ...(money === undefined ? {} : { priceWon: mToWon(money) }) };
  }),
});

const LCK = "LCK";
const LCK_CL = "LCK CL";

const lck = (team: TeamCode, pricesM?: readonly number[]): TeamRosters => ({ team, lck: roster(team, LCK, ROSTERS[team], pricesM) });

/** Academy players are in the pool like FPL's reserves, at cheap-pick prices; there is no academy coach. */
const T1_ACADEMY_PRICES = [5.0, 5.0, 5.5, 5.0, 5.0];

const SHEEP = "https://www.sheepesports.com/";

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
  hangul: "스플릿 1",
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
    },
    { name: "Play-In", fixtures: [], results: [], thisWeek: 0, openResults: 0, starts: "10 Mar", groups: [] },
    { name: "Playoffs", fixtures: [], results: [], thisWeek: 0, openResults: 0, starts: "24 Mar", groups: [] },
  ],
  teams: [
    {
      ...lck("T1", T1_PRICES_M),
      academy: roster(
        "T1 Esports Academy",
        LCK_CL,
        [["Haru", "김하루"], ["Sejin", "박세진"], ["Dowon", "이도원"], ["Minjae", "최민재"], ["Yunho", "정윤호"]],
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
  news: {
    source: "Sheep Esports",
    headlines: [
      { headline: "T1 win four in a row after their opening loss to GEN", date: "15 Jan", url: SHEEP },
      { headline: 'Kiin: "Canyon makes the top side easy"', date: "15 Jan", url: SHEEP },
      { headline: "BNK FEARX bench their jungler for Sunday", date: "14 Jan", url: SHEEP },
      { headline: "DK's Siwoo leads every top laner in solo kills", date: "14 Jan", url: SHEEP },
      { headline: "Week 3 preview: T1 v DK on Saturday", date: "12 Jan", url: SHEEP },
    ],
    moreUrl: SHEEP,
  },
  yours: { stage: 0, week: LINEUP_WEEK, starters: STARTERS },
};

// One story on every page: the preview's made-up week (src/fixtures/weeks.ts, NOW) told the same way
// wherever two screens name the same figure. Each test is a clash testers found on staging (30 Nov 2026).

import { describe, expect, test } from "vitest";
import { MANAGERS, TOP_MANAGER, WEEK3_SO_FAR } from "../fixtures/managers";
import { SERIES_BY_WEEK, seriesPointsIn, statsOf, weekPointsOf } from "../fixtures/players";
import { FAKER_SEASON, playedBy } from "../fixtures/t1Season";
import { MY_WEEK3, POINTS_WEEK, WEEK3_SERIES_AT_POINTS, WEEK4_DEADLINE, WEEK4_FREE_TRANSFERS, WEEK4_SERIES } from "../fixtures/week3";
import { sum } from "../parts";
import { FROM_PICK_TEAM, FROM_POINTS } from "./coach-card/fixtures";
import { FAKER, KKOMA } from "./compare/fixtures";
import { CARD_FROM_PICK_TEAM, CARD_FROM_POINTS } from "./player-card/fixtures";
import { FOLLOWING } from "./following/fixtures";
import { HOME_LIVE } from "./home/fixtures";
import { LCK_HUB } from "./lck-hub/fixtures";
import { LEAGUES } from "./leagues/fixtures";
import { LIVE_NOW } from "./live/fixtures";
import { PERFECT_WEEKS } from "./perfect-game/fixtures";
import { PICK_TEAM_DATA } from "./pick-team/fixtures";
import { POINTS_FIXTURE, POINTS_WEEKS } from "./points/fixtures";
import { PROFILES } from "./profile/fixtures";
import { SERIES_BY_ID } from "./series/fixtures";
import { STATS_BY_SPAN } from "./stats/fixtures";
import { TRANSFERS_NOW } from "./transfers/fixtures";

test("one clock, one deadline: Home, Pick Team, Transfers and the LCK hub count down to the same Week 4 deadline", () => {
  const { days, hours, minutes } = HOME_LIVE.deadline.countdown;
  expect(`${days}d ${hours}h ${minutes}m`).toBe(WEEK4_DEADLINE.countdown);
  expect(HOME_LIVE.deadline.local).toBe(WEEK4_DEADLINE.local);
  for (const deadline of [PICK_TEAM_DATA.deadline, TRANSFERS_NOW.deadline, LCK_HUB.deadline]) expect(deadline).toMatchObject({ local: WEEK4_DEADLINE.local, countdown: WEEK4_DEADLINE.countdown });
});

test("free transfers: Transfers opens with Home's count, nothing confirmed and nothing staged", () => {
  expect(HOME_LIVE.deadline.freeTransfers).toBe(WEEK4_FREE_TRANSFERS);
  expect(TRANSFERS_NOW.rules.freeTransfers).toBe(WEEK4_FREE_TRANSFERS);
  expect(TRANSFERS_NOW.confirms).toEqual([]);
  expect(TRANSFERS_NOW.initialPlan).toEqual({ sold: {}, replacing: null });
});

test("Home's warning row is Pick Team's news on the same starter", () => {
  for (const d of HOME_LIVE.deadline.doubts) {
    const news = PICK_TEAM_DATA.players[d.name.toLowerCase()]?.news;
    expect(news, d.name).toEqual({ flag: d.flag, note: d.note });
  }
});

describe("one owned % a player", () => {
  test("Home's star and flop, Points' Your week, Transfers, Pick Team and the card all show Stats'", () => {
    for (const p of [...HOME_LIVE.week.starFlop!.stars, ...HOME_LIVE.week.starFlop!.flops]) expect(p.eoPct, p.name).toBe(statsOf(p.name).ownedPct);
    for (const [, week] of POINTS_WEEKS) for (const p of week.yourWeek) expect(p.ownedPct, p.name).toBe(statsOf(p.name).ownedPct);
    for (const p of [...TRANSFERS_NOW.squad, ...TRANSFERS_NOW.players]) expect(p.stats?.ownedPct, p.name).toBe(statsOf(p.name).ownedPct);
    for (const p of Object.values(PICK_TEAM_DATA.players)) expect(p.stats?.ownedPct, p.name).toBe(statsOf(p.name).ownedPct);
    expect(CARD_FROM_PICK_TEAM.ownedPct).toBe(statsOf("Faker").ownedPct);
  });
});

describe("one figure a player a week", () => {
  test("Home's Week 2 star and flop score what Points' Week 2 and Stats' Week 2 give them", () => {
    const week2 = STATS_BY_SPAN["week-2"]?.players ?? [];
    for (const p of [...HOME_LIVE.week.starFlop!.stars, ...HOME_LIVE.week.starFlop!.flops]) {
      expect(p.points, p.name).toBe(weekPointsOf(p.name, 2));
      const row = week2.find((r) => r.name === p.name) ?? STATS_BY_SPAN["week-2"]?.coaches.find((r) => r.name === p.name);
      expect(row?.points, p.name).toBe(p.points);
    }
    for (const p of POINTS_WEEKS.get(2)?.starters ?? []) {
      const raw = p.captain ? p.captain.before : p.points;
      expect(raw, p.name).toBe(weekPointsOf(p.name, 2));
    }
  });

  test("Stats' weeks are each week's points, not the season's", () => {
    const season = STATS_BY_SPAN.season?.players ?? [];
    for (const week of [1, 2, 3]) {
      const rows = STATS_BY_SPAN[`week-${week}`]?.players ?? [];
      for (const r of rows.filter((r) => r.games > 0)) expect(r.points, `${r.name} Week ${week}`).toBe(weekPointsOf(r.name, week));
    }
    expect(STATS_BY_SPAN["week-3"]?.players.map((r) => r.points)).not.toEqual(season.map((r) => r.points));
  });

  test("Faker's card: every History row has its week and his points in that series; his last three match Points'", () => {
    for (const row of CARD_FROM_PICK_TEAM.history?.rows ?? []) {
      expect(row.week, row.id).toBeGreaterThan(0);
      expect(row.points, row.id).toBe(seriesPointsIn("Faker", row.id));
    }
    expect(playedBy(FAKER_SEASON).map((s) => s.id)).not.toContain("w3-sat-2");
    const live = CARD_FROM_PICK_TEAM.past.find((s) => s.live);
    expect(live?.points).toBe(seriesPointsIn("Faker", "w3-sat-2"));
    expect(CARD_FROM_POINTS).toBe(CARD_FROM_PICK_TEAM);
    expect(CARD_FROM_PICK_TEAM.season.points).toBe(statsOf("Faker").points);
  });
});

describe("one card a player", () => {
  test("Pick Team, Transfers, Compare and the cards give the same last 3, T1 v DK so far", () => {
    const faker = [11, 12, 5];
    expect(PICK_TEAM_DATA.players.faker?.stats?.last3.map((s) => s.points)).toEqual(faker);
    expect(CARD_FROM_PICK_TEAM.past.map((s) => s.points)).toEqual(faker);
    expect(TRANSFERS_NOW.cards.faker?.last3.map((s) => s.points)).toEqual(faker);
    expect(FAKER.last3.map((s) => s.points)).toEqual(faker);
    expect(KKOMA.last3.map((s) => s.points)).toEqual(FROM_PICK_TEAM.past.map((s) => s.points));
    expect(PICK_TEAM_DATA.players.kkoma?.stats?.last3.map((s) => s.points)).toEqual(FROM_PICK_TEAM.past.map((s) => s.points));
  });

  test("Pick Team, Transfers, Compare and the cards rank him the same among his role", () => {
    const faker = PICK_TEAM_DATA.players.faker?.stats;
    expect([faker?.formRank, faker?.ownedRank, faker?.seasonRank]).toEqual([CARD_FROM_PICK_TEAM.formPlace, CARD_FROM_PICK_TEAM.ownedPlace, CARD_FROM_PICK_TEAM.season.place]);
    expect([faker?.seasonRank, faker?.ownedRank]).toEqual([TRANSFERS_NOW.cards.faker?.pointsRank, TRANSFERS_NOW.cards.faker?.ownedRank]);
    expect(FAKER.season.rank).toBe(faker?.seasonRank);
    const kkoma = PICK_TEAM_DATA.players.kkoma?.stats;
    expect([kkoma?.formRank, kkoma?.ownedRank, kkoma?.seasonRank]).toEqual([FROM_PICK_TEAM.meta.formRank, FROM_PICK_TEAM.meta.ownedRank, FROM_PICK_TEAM.season.rank]);
    expect(KKOMA.season.rank).toBe(kkoma?.seasonRank);
  });

  test("the coach card is one moment from Pick Team and Points, and Faker's champions add up to his games", () => {
    expect({ ...FROM_PICK_TEAM, roster: undefined }).toEqual(FROM_POINTS);
    expect(sum((CARD_FROM_PICK_TEAM.champions ?? []).map((c) => c.games))).toBe(CARD_FROM_PICK_TEAM.season.games);
  });
});

test("Week 3 has one set of figures: Home, Points, Live and Perfect game", () => {
  const perfect = PERFECT_WEEKS.get(3);
  const sets = [
    { points: HOME_LIVE.week.points, average: HOME_LIVE.week.average, highest: HOME_LIVE.week.highest },
    { points: POINTS_FIXTURE.total, average: POINTS_FIXTURE.average, highest: POINTS_FIXTURE.highest?.points },
    { points: LIVE_NOW.panel.week.total, average: LIVE_NOW.panel.week.average, highest: LIVE_NOW.panel.week.highest?.points },
    { points: perfect?.yours, average: perfect?.average, highest: perfect?.highest },
  ];
  for (const set of sets) expect(set).toEqual({ points: MY_WEEK3.liveTotal, average: POINTS_WEEK.average, highest: POINTS_WEEK.highest });
  expect(perfect?.final).toBe(false);
  expect(HOME_LIVE.week.final).toBe(false);
});

test("every Highest › opens the top manager, whose week shows that Highest", () => {
  const top = PROFILES[TOP_MANAGER.id];
  const weekOf = (n: number) => top?.weeks.find((w) => w.week === n)?.points;
  expect([HOME_LIVE.week.highestBy, POINTS_FIXTURE.highest?.by, LIVE_NOW.panel.week.highest?.by, PERFECT_WEEKS.get(3)?.highestBy]).toEqual(Array(4).fill(TOP_MANAGER.id));
  for (const [week, data] of POINTS_WEEKS) expect(weekOf(week), `Week ${week}`).toBe(data.highest?.points);
  for (const [week, data] of PERFECT_WEEKS) expect(weekOf(week), `Week ${week}`).toBe(data.highest);
  const overall = LEAGUES.overall?.tables.Season?.runs.flat().find((r) => r.managerId === TOP_MANAGER.id);
  expect(overall?.week).toBe(POINTS_WEEK.highest);
});

test("a followed manager's week so far is the same in Following's picker, the Pub League and her profile", () => {
  const pub = LEAGUES["pub-league"]?.tables.Season?.runs.flat() ?? [];
  for (const [id, points] of Object.entries(WEEK3_SO_FAR)) {
    const manager = MANAGERS[id as keyof typeof WEEK3_SO_FAR];
    expect(pub.find((r) => r.manager === manager.name)?.week, id).toBe(points);
    expect(FOLLOWING.receivers[id]?.pointsSoFar ?? points, id).toBe(points);
  }
  expect(PROFILES[MANAGERS.minji.id]?.weeks.find((w) => w.week === 3)?.points).toBe(WEEK3_SO_FAR.minji);
  const minjiRow = pub.find((r) => r.manager === MANAGERS.minji.name);
  expect(PROFILES[MANAGERS.minji.id]?.leagues.find((l) => l.id === "pub-league")?.rank).toBe(minjiRow?.rank);
});

test("every series row opens a Series page, in the state the rest of the preview shows it", () => {
  const rows = [
    ...SERIES_BY_WEEK.flat(),
    ...WEEK4_SERIES,
    ...LCK_HUB.stages.flatMap((s) => [...s.fixtures, ...s.results].flatMap((w) => w.series)),
    ...HOME_LIVE.series.rows,
    ...[...POINTS_WEEKS.values()].flatMap((w) => w.series),
  ];
  for (const s of rows) expect(SERIES_BY_ID[s.id], s.id).toBeDefined();
  for (const s of WEEK3_SERIES_AT_POINTS) {
    const state = SERIES_BY_ID[s.id]?.state;
    expect(state, s.id).toBe(s.state === "live" ? "live" : s.state === "next" ? "next" : "final");
  }
});

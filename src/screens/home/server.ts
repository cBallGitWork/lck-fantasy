// The server's reads as Home's shapes (spec/12, Home; #817): the manager's own week as Points scores it, the open
// week as Pick Team reads it, and what Home alone reads. Pure, so it is tested without a deployment.
import type { AllManagers, NamedPick, WeekManagers } from "../../../convex/gameweeks/allManagers";
import type { HomeFacts } from "../../../convex/gameweeks/homeFacts";
import type { WeekSeries } from "../../../convex/gameweeks/liveWeek";
import type { MyLeague } from "../../../convex/leagues/page";
import type { TablePage } from "../../../convex/leagues/tablePage";
import { captainsOf, type Armband } from "../../../convex/squads/carry";
import { allPicks, pickKey, playerKey, type Pick as SquadPick, type Squad } from "../../../convex/squads/squad";
import { SEASON_DATA } from "../../../shared/region";
import { MS_PER_MINUTE } from "../../../shared/time";
import type { StoredNews } from "../../../convex/world/news";
import type { StoredStream } from "../../../convex/world/streams";
import { withLive } from "../../fixtures/streams";
import { knownBuffs } from "../../fixtures/week3";
import { countdownOf, faceOff, momentIn, type SplitStanding } from "../../parts";
import { flexPlays, RIFT_SLOT_OF } from "../../rift";
import { seriesRow } from "../../server/games";
import type { FollowingData, SeriesItem } from "../following/feed";
import type { ShownBreak } from "../../server/betweenSplits";
import { leagueName, myRow, tierOf } from "../../server/leagues";
import { shownWeek, type ShownSeries, type ShownWeek, type ToCome } from "../../server/liveWeek";
import { scoredWeek, type MyWeek } from "../../server/myPoints";
import { flagIn } from "../../server/news";
import { cardOfKey, doesOf, heldOf, idOfKey, needsNewTeam, splitName, type OnSale, type ServerWeek } from "../../server/week";
import { headFigures, wholePct, type WeekFigures } from "../../server/weekFigures";
import { guestPlayerOf, leftToPick, possible, stillListed } from "../pick-team-signed-out/pick";
import { firstDeadlines, nextDeadlines, type Deadline } from "./deadlines";
import type { Doubt, HomeBreakData, HomeData, HomeDeadline, HomeFollowing, HomeIdleData, HomeShared, HomeWeek, InSeries, ManagersWeek, PlayedBuff, WeekPick } from "./types";

/** What Home is drawn from. `played` is the team's latest week past its deadline, none before its first; `open` the
 *  week being picked for, none once the season's last deadline has passed. */
export interface HomeReads {
  facts: HomeFacts & AllManagers;
  played: { week: MyWeek; games: ShownWeek; figures: WeekFigures | null } | null;
  /** With no `played`, the region's week being played, for its live series (#1059). */
  playing?: { gameweek: number; games: ShownWeek } | null;
  open: { week: ServerWeek; schedule: readonly WeekSeries[] } | null;
  onSale: OnSale;
  /** The squad this browser kept from Pick your squad, part-picked or whole. */
  kept?: Squad;
  leagues: readonly MyLeague[];
  tableOf: (league: string) => TablePage | null | undefined;
  /** Who you follow, with the latest gameweek's feed. */
  following: FollowingData;
  /** The break between two splits, and nothing of a week being picked for; none outside one. */
  between?: ShownBreak | null;
  /** Your rank in the split being played, where it stands beside Overall's. */
  overallSplit?: SplitStanding;
  /** The region's streams as an admin keeps them. */
  streams: readonly StoredStream[];
  /** The region's news as an admin keeps it. */
  news: readonly StoredNews[];
  /** The manager's remembered stream. */
  pickedStream: string;
  now: number;
  zone: string;
}

/** A buff by what it does, under its name in the season's data; none for one played before the season's
 *  data dropped it, as Coach Diff was: Home still opens, without it. */
function buffOf(effect: PlayedBuff["effect"]): PlayedBuff | undefined {
  const buff = knownBuffs().find((one) => one.effect === effect);
  if (buff === undefined) {
    console.error(`The season has no ${effect} buff.`);
    return undefined;
  }
  return { effect, name: buff.name, does: doesOf(buff.name) };
}

/** The coach's multiplier while his buff is on. */
const coachTimes = (buff: PlayedBuff | undefined) =>
  buff?.effect === "coachMultiplier" ? SEASON_DATA.settings.buffs.find((one) => one.effect === buff.effect)?.multiplier : undefined;

/** The buff played for the week being picked for; none with none. */
function openBuff(week: ServerWeek): PlayedBuff | undefined {
  const effect = week.buffs.find((one) => one.name === week.buff)?.effect;
  return effect && buffOf(effect);
}

/** Each of the week's starters flagged for one of `toCome`, its series still to come, the coach too, never the bench (spec/12,
 *  Home; Craig, 28 Dec 2026): `Siwoo · Not starting Wed`. None before a new split's team is saved. Schedule marks the same. */
export function doubtsOf(week: ServerWeek | null, toCome: Parameters<typeof flagIn>[2], { onSale, news, zone }: Pick<HomeReads, "onSale" | "news" | "zone">): Doubt[] {
  if (week === null || week.startsAnew) return [];
  const names = new Map(heldOf(week, onSale).map(({ pick, name }) => [pickKey(pick), name]));
  return week.squad.starters.flatMap(({ pick }) => {
    const flagged = flagIn(news, pick, toCome, zone);
    return flagged ? [{ id: pick.id, name: names.get(pickKey(pick)) ?? pick.id, team: pick.teamId, role: RIFT_SLOT_OF[pick.role], ...flagged }] : [];
  });
}

/** The coming deadline and the three after, with the starters who may not play. */
function deadlineOf(reads: HomeReads): HomeDeadline | null {
  const { facts, open, now, zone } = reads;
  if (open === null) return null;
  const { week } = open;
  const calendar = facts.deadlines.map(({ split, gameweek, at }): Deadline => ({ split: splitName(split), week: gameweek, at }));
  const current: Deadline = { split: splitName(week.split), week: week.gameweek, at: week.deadline };
  const buff = openBuff(week);
  return {
    week: week.gameweek,
    local: momentIn(week.deadline, zone),
    countdown: countdownOf(Math.max(0, Math.ceil((week.deadline - now) / MS_PER_MINUTE))),
    freeTransfers: week.transfers.unlimited ? null : week.transfers.freeLeft,
    ...(needsNewTeam(week, now) && { needsTeam: true as const }),
    ...(buff && { buff }),
    doubts: doubtsOf(week, toComeOf(open.schedule), reads),
    next: nextDeadlines(calendar, current).map(({ split, week: number, at }) => ({ week: number, ...(split !== current.split && { split }), local: momentIn(at, zone) })),
  };
}

/** The played week's total, Average and Highest, with the last final week's star and flop. */
function weekOf({ facts, played }: HomeReads, mine: ReadonlySet<string>): HomeWeek | null {
  if (played === null) return null;
  const { week, games, figures } = played;
  const { average, highest } = headFigures(figures);
  const pick = ({ key, name, team, points, effectiveOwnership }: NamedPick): WeekPick => ({ id: idOfKey(key), name, team, go: cardOfKey(key), points, eoPct: wholePct(effectiveOwnership), ...(mine.has(key) && { mine: true }) });
  const { starFlop } = facts;
  const buff = week.buff && buffOf(week.buff.effect);
  return {
    week: week.gameweek,
    final: games.final,
    points: scoredWeek(week, games).total,
    average,
    highest: highest?.points ?? null,
    highestBy: highest?.by ?? null,
    ...(buff && { buff: buff.name }),
    ...(starFlop && { starFlop: { week: starFlop.gameweek, stars: starFlop.stars.map(pick), flops: starFlop.flops.map(pick) } }),
  };
}

/** Overall as the head's tier, and the other leagues' ranks. */
function leaguesOf({ leagues, tableOf, overallSplit }: HomeReads): Pick<HomeShared, "overall" | "overallSplit" | "leagues"> {
  const overall = leagues.find(({ kind }) => kind === "overall");
  const table = overall && tableOf(overall.id);
  const row = myRow(table);
  return {
    overall: { tier: tierOf(row, table?.size ?? 0), rank: row?.rank ?? null, move: row?.move ?? null },
    ...(overallSplit && { overallSplit }),
    leagues: leagues.filter((one) => one !== overall).map((league) => {
      const mine = myRow(tableOf(league.id));
      return { id: league.id, name: leagueName(league), rank: mine?.rank ?? null, move: mine?.move ?? null };
    }),
  };
}

/** The seven starters and the bench, each with his opponents in `series`. */
function squadLineup(squad: Squad, armband: Armband | null, buff: PlayedBuff | undefined, nameOf: (pick: SquadPick) => string, series: readonly (ShownSeries | ToCome)[]): Pick<HomeIdleData, "lineup" | "bench" | "lineupBuff"> {
  const captains = new Set((armband ? captainsOf(armband) : []).map(playerKey));
  const times = coachTimes(buff);
  const card = (pick: SquadPick) => ({
    id: pick.id,
    name: nameOf(pick),
    team: pick.teamId,
    go: cardOfKey(pickKey(pick)),
    opponents: series.filter(({ teams }) => teams.includes(pick.teamId)).map(({ teams: [home, away] }) => (home === pick.teamId ? away : home)),
  });
  return {
    ...(buff && { lineupBuff: buff }),
    lineup: squad.starters.map(({ slot, pick }) => {
      const plays = flexPlays(RIFT_SLOT_OF[slot], RIFT_SLOT_OF[pick.role]);
      return { slot: RIFT_SLOT_OF[slot], ...card(pick), ...(plays && { plays }), ...(captains.has(pickKey(pick)) && { mark: "C" as const }), ...(pick.role === "coach" && times !== undefined && { times }) };
    }),
    bench: squad.bench.map((pick) => ({ role: RIFT_SLOT_OF[pick.role], ...card(pick) })),
  };
}

/** The whole squad waiting on Pick your squad for a new split's Save team, as today's list has it; none part-picked. Its
 *  Captain is given on saving. */
function waitingOf({ kept, onSale, now }: LineupReads, week: ServerWeek): Squad | null {
  if (kept === undefined || !needsNewTeam(week, now)) return null;
  const players = onSale.map(guestPlayerOf);
  const squad = stillListed(possible(kept, players, week.rules.squad), players);
  return leftToPick(squad, week.rules.squad) === 0 ? squad : null;
}

/** Your nine who have played in the live series, with their points in it. */
function inSeriesOf({ week, games }: NonNullable<HomeReads["played"]>, live: ShownSeries): InSeries[] {
  const { starters, bench } = scoredWeek(week, games);
  return [...starters, ...bench].flatMap(({ name, pick, captain, played }) => {
    const one = played.find(({ series }) => series === live);
    return one ? [{ id: pick.id, name, team: pick.teamId, go: cardOfKey(pickKey(pick)), points: one.pick.points, ...(captain && { mark: "C" as const }) }] : [];
  });
}

/** The break between two splits (spec/12, Home): the next split's first deadlines once its dates are out, and the season's points. */
function breakOf({ facts, leagues, tableOf, zone }: HomeReads, { over, next }: ShownBreak): Pick<HomeBreakData, "state" | "over" | "next" | "seasonPoints"> {
  const overall = leagues.find(({ kind }) => kind === "overall");
  return {
    state: "break",
    over,
    next: next && {
      split: next.split,
      opens: next.opens,
      countdown: next.countdown,
      deadlines: firstDeadlines(facts.deadlines.filter(({ split }) => split === next.number)).map(({ gameweek, at }) => ({ week: gameweek, local: momentIn(at, zone) })),
    },
    seasonPoints: myRow(overall && tableOf(overall.id))?.total ?? null,
  };
}

/** The rows Following shows on Home (docs/design/approved/home/). */
const FOLLOWING_ROWS = 3;

/** The latest gameweek's newest series of the managers you follow; none before one has ended. */
function followingOf({ feed: [latest] }: FollowingData): HomeFollowing | null {
  const series = (latest?.items ?? []).filter((item): item is SeriesItem => item.kind === "series").slice(0, FOLLOWING_ROWS);
  if (latest === undefined || series.length === 0) return null;
  return {
    week: latest.week,
    final: !latest.notFinal,
    cheerable: latest.cheerable,
    items: series.map(({ id, manager, home, away, points }) => ({ id, managerId: manager.id, manager: manager.team, series: faceOff(home, away), points })),
  };
}

/** All managers' counts as Home shows them (spec/12, Home; approved/home/, What binds 7): while the week being played is Home's, its
 *  most captained under it, then the most bought and sold for the week being picked for so far; else all three for the week being
 *  picked for so far. A group with nothing in it is left out. */
function managersOn(reads: HomeReads, mine: ReadonlySet<string>): ManagersWeek[] {
  const counted = (gameweek: number | undefined) => reads.facts.managers.find((one) => one.gameweek === gameweek);
  const group = (week: WeekManagers | undefined, soFar: boolean, kinds: readonly ManagersWeek["facts"][number]["kind"][]): ManagersWeek[] => {
    if (week === undefined) return [];
    const facts = kinds.flatMap((kind) => {
      const pick = week[kind];
      return pick ? [{ kind, id: idOfKey(pick.key), name: pick.name, team: pick.team, go: cardOfKey(pick.key), value: kind === "captained" ? wholePct(pick.count / week.managers) : pick.count, ...(mine.has(pick.key) && { mine: true }) }] : [];
    });
    return facts.length === 0 ? [] : [{ week: week.gameweek, soFar, facts }];
  };
  const open = counted(reads.open?.week.gameweek);
  if (!showsPlayed(reads)) return group(open, true, ["captained", "bought", "sold"]);
  return [...group(counted(reads.played!.week.gameweek), false, ["captained"]), ...group(open, true, ["bought", "sold"])];
}

/** What Home's lineup is drawn from. */
export type LineupReads = Pick<HomeReads, "played" | "open" | "onSale" | "kept" | "between" | "now">;

/** Home shows the week being played until it is final, or with none open to pick for; else the week being picked for. */
const showsPlayed = ({ played, open }: Pick<HomeReads, "played" | "open">): boolean => played !== null && (!played.games.final || open === null);

/** The series still to come in the week being picked for. */
const toComeOf = (schedule: readonly WeekSeries[]) => shownWeek({ final: false, series: [] }, [], schedule, 0).toCome;

/** Home's lineup and the week it is for (spec/12, Home): the week being played's until it is final, then the week being picked
 *  for's, a new split's nine waiting in this browser too; none between the splits or while a series is live, when Home shows no lineup,
 *  nor with neither week. */
export function lineupOf(reads: LineupReads): Pick<HomeIdleData, "lineupWeek" | "lineup" | "bench" | "lineupBuff" | "unsaved"> | null {
  const { played, open, onSale } = reads;
  if (reads.between && played !== null) return null;
  if (showsPlayed(reads)) {
    const { week, games } = played!;
    if (games.series.some((one) => one.live !== undefined)) return null;
    const names = new Map(week.names.map(({ key, name }) => [key, name]));
    return { lineupWeek: week.gameweek, ...squadLineup(week.squad, week.armband, week.buff ? buffOf(week.buff.effect) : undefined, (pick) => names.get(pickKey(pick)) ?? pick.id, [...games.series, ...games.toCome]) };
  }
  if (open === null) return null;
  const { week, schedule } = open;
  const toCome = toComeOf(schedule);
  if (week.startsAnew) {
    const waiting = waitingOf(reads, week);
    if (waiting === null) return { lineupWeek: week.gameweek, lineup: [], bench: [] };
    const listed = new Map(onSale.map((pick) => [pickKey(pick), pick.name]));
    return { lineupWeek: week.gameweek, unsaved: true, ...squadLineup(waiting, null, undefined, (pick) => listed.get(pickKey(pick)) ?? pick.id, toCome) };
  }
  const names = new Map(heldOf(week, onSale).map(({ pick, name }) => [pickKey(pick), name]));
  return { lineupWeek: week.gameweek, ...squadLineup(week.squad, week.armband, openBuff(week), (pick) => names.get(pickKey(pick)) ?? pick.id, toCome) };
}

/** The page's data: between the splits, or a series live, or the lineup and series of the week being played until it is final, then of the
 *  week being picked for. Between the splits All managers shows the last week's Star and Flop alone, as its picture. */
export function homeOf(reads: HomeReads): HomeData {
  const { facts, played, open, zone } = reads;
  // A wiped team is nobody's (spec/03): the open week's nine are the manager's only once saved for its split.
  const latest = open && !open.week.startsAnew ? open.week.squad : played?.week.squad;
  const mine = new Set(latest ? allPicks(latest).map(pickKey) : []);
  const base = {
    team: facts.teamName,
    ...leaguesOf(reads),
    deadline: deadlineOf(reads),
    following: followingOf(reads.following),
    followsNoOne: reads.following.following.length === 0,
    requests: reads.following.requests.length,
    managers: managersOn(reads, mine),
    week: weekOf(reads, mine),
  };
  if (reads.between && played !== null) return { ...base, deadline: null, managers: [], series: { week: played.week.gameweek, rows: [] }, ...breakOf(reads, reads.between) };
  const rowsOf = (series: readonly (ShownSeries | ToCome)[]) => series.map((one) => seriesRow(one, zone));

  if (played === null && open === null) throw new Error("A team with no week played and none open has no Home.");
  const series = showsPlayed(reads)
    ? { week: played!.week.gameweek, rows: rowsOf([...played!.games.series, ...played!.games.toCome]) }
    : { week: open!.week.gameweek, rows: rowsOf(toComeOf(open!.schedule)) };
  // With no week of their own yet, the region's week being played still brings its live series, with none of theirs in it (#1059).
  const playing = played === null ? reads.playing : null;
  const live = (showsPlayed(reads) ? played!.games : playing?.games)?.series.find((one) => one.live !== undefined);
  if (live?.live) {
    const [home, away] = live.teams;
    const buff = played?.week.buff && buffOf(played.week.buff.effect);
    const shown = playing ? { week: playing.gameweek, rows: rowsOf([...playing.games.series, ...playing.games.toCome]) } : series;
    return { ...base, series: shown, state: "live", live: { home, away, score: live.score, game: live.live.game, bestOf: live.bestOf }, streams: withLive(reads.streams, true), pickedStream: reads.pickedStream, inSeries: played ? inSeriesOf(played, live) : [], ...(buff && { liveBuff: buff }) };
  }
  return { ...base, series, state: "idle", ...lineupOf(reads)! };
}

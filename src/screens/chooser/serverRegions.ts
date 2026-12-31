// The home page's reads of each region the site opens, from the server and this browser. A region that can't be read is said
// in the console and left out, so one failing never takes the page, or the other region, with it.
import { useQueries } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import { SITE_REGIONS, siteSeasonOf, type RegionKey } from "../../../shared/region";
import { momentIn, useZone, weekName } from "../../parts";
import { allPicks, type Squad } from "../../../convex/squads/squad";
import { isBench, RIFT_SLOT_OF, squadSize, SQUAD_SLOTS } from "../../rift";
import { competitionIdOf, readGuestSquad, readInviteCode, withStorage } from "../pick-team-signed-out/guestSquad";
import { bankOf, guestPlayerOf, holders, leftToPick, possible, stillListed } from "../pick-team-signed-out/pick";
import { SERIES_SHOWN, type HomeRegion, type HomeRegions, type HomeWeek, type KeptPick, type KeptSquad, type SiteRegion } from "./regions";

type FrontDoor = FunctionReturnType<typeof api.signIn.frontDoor.frontDoor>;
type Scorers = FunctionReturnType<typeof api.gameweeks.topScorers.topScorers>;
type Schedule = FunctionReturnType<typeof api.gameweeks.liveWeek.weekSchedule>;

/** Both made once, as the site's regions never change: `useQueries` resubscribes whenever its object is a new one (#1252). */
const FRONT_DOORS = Object.fromEntries(SITE_REGIONS.map(({ key, season }) => [key, { query: api.signIn.frontDoor.frontDoor, args: season }]));
const TOP_SCORERS = Object.fromEntries(SITE_REGIONS.map(({ key, season }) => [key, { query: api.gameweeks.topScorers.topScorers, args: season }]));

/** Each region's answer; undefined while it is read, or its Error. */
type Reads<T> = Record<string, T | Error | undefined>;

/** Says once each read that failed. */
function useSaid(what: string, reads: Reads<unknown>) {
  const failed = SITE_REGIONS.flatMap(({ key, name }) => (reads[key] instanceof Error ? [`${name}: ${(reads[key] as Error).message}`] : [])).join("; ");
  useEffect(() => {
    if (failed) console.error(`The home page couldn't read ${what}, so it is left out. ${failed}`);
  }, [what, failed]);
}

const answered = <T>(read: T | Error | undefined): T | undefined => (read instanceof Error ? undefined : read);

/** The squad this browser kept for a region; none where nothing is kept, or it can't be read (its pick-a-team page says so, and forgets it). */
const keptIn = ({ name, season }: SiteRegion): Squad | undefined =>
  withStorage((storage) => {
    const kept = readGuestSquad(storage, competitionIdOf(season), name);
    return kept.kept === "squad" && allPicks(kept.squad).length > 0 ? kept.squad : undefined;
  }, undefined);

/** A kept squad as today's list has it, as its pick-a-team page would open it; with no list yet, by the names it was kept under. */
export function shownSquad(kept: Squad, door: NonNullable<FrontDoor> | undefined, key: RegionKey): KeptSquad | undefined {
  if (door === undefined) {
    const settings = siteSeasonOf(key).settings.squad;
    const picks: Partial<Record<(typeof SQUAD_SLOTS)[number], KeptPick>> = {};
    for (const { slot, pick } of kept.starters) picks[RIFT_SLOT_OF[slot]] = { team: pick.teamId, name: pick.id };
    SQUAD_SLOTS.filter(isBench).forEach((slot, i) => {
      const pick = kept.bench[i];
      if (pick) picks[slot] = { team: pick.teamId, name: pick.id };
    });
    return { picks, left: leftToPick(kept, settings), size: squadSize(settings) };
  }
  const { squad: settings, budget } = door.rules;
  const players = door.picks.map(guestPlayerOf);
  const squad = stillListed(possible(kept, players, settings), players);
  if (allPicks(squad).length === 0) return undefined;
  return { picks: holders(squad, players), left: leftToPick(squad, settings), size: squadSize(settings), bank: bankOf(squad, players, budget) ?? undefined };
}

/** The week's first series; one missing a team is a knockout slot not yet filled, and shows once both teams are known. */
function weekOf(key: RegionKey, gameweek: number, schedule: Schedule, zone: string): HomeWeek {
  const shown = [...schedule]
    .sort((a, b) => a.startsAt - b.startsAt)
    .flatMap(({ id, teams: [home, away], startsAt, bestOf }) => (home && away ? [{ id, day: momentIn(startsAt, zone, { date: true, time: false }), time: momentIn(startsAt, zone, { day: false }), teams: [home, away] as const, bestOf }] : []))
    .slice(0, SERIES_SHOWN);
  const lengths = new Set(shown.map(({ bestOf }) => bestOf));
  return { week: weekName(gameweek, siteSeasonOf(key)), bestOf: lengths.size === 1 ? shown[0]!.bestOf : undefined, series: shown };
}

/** Every region as the page shows it. */
export function useServerRegions(): HomeRegions {
  const zone = useZone();
  const doors: Reads<FrontDoor> = useQueries(FRONT_DOORS);
  const tops: Reads<Scorers> = useQueries(TOP_SCORERS);
  // Each region's open week, as one word, so the schedules are asked for again only when a week changes.
  const open = SITE_REGIONS.map(({ key }) => answered(doors[key])?.gameweek ?? "").join();
  const schedules: Reads<Schedule> = useQueries(
    useMemo(() => {
      const weeks = open.split(",");
      return Object.fromEntries(SITE_REGIONS.flatMap(({ key, season }, i) => (weeks[i] ? [[key, { query: api.gameweeks.liveWeek.weekSchedule, args: { ...season, gameweek: Number(weeks[i]) } }]] : [])));
    }, [open]),
  );
  useSaid("a region's deadline", doors);
  useSaid("a region's top scorers", tops);
  useSaid("a region's series", schedules);
  const kept = useMemo(() => new Map(SITE_REGIONS.map((region) => [region.key, keptIn(region)])), []);
  const [loaded] = useState(() => Date.now());
  const invited = useMemo(() => withStorage(readInviteCode, undefined) !== undefined, []);

  const regionOf = ({ key }: SiteRegion): HomeRegion => {
    const door = answered(doors[key]);
    const top = answered(tops[key]);
    const schedule = answered(schedules[key]);
    const inviteOnly = door?.inviteOnly === true && !invited;
    // The next split's picking hasn't opened: its pick-a-team page sends a visitor back till then.
    const opensLater = door != null && door.opensAt !== null && (door.simNow ?? loaded) < door.opensAt;
    const squad = kept.get(key);
    return {
      picking: door && { deadline: momentIn(door.deadline, zone, { date: true }), inviteOnly },
      // Not read, the teams stand in, as before a week has finished.
      top: tops[key] instanceof Error ? null : top && { week: weekName(top.gameweek, siteSeasonOf(key)), scorers: top.scorers.map(({ role, ...scorer }) => ({ ...scorer, slot: RIFT_SLOT_OF[role] })) },
      week: door === null ? null : door && schedule && weekOf(key, door.gameweek, schedule, zone),
      // Nothing to finish where nobody can pick.
      kept: squad === undefined || door === null || inviteOnly || opensLater ? undefined : shownSquad(squad, door, key),
    };
  };
  return Object.fromEntries(SITE_REGIONS.map((region) => [region.key, regionOf(region)])) as HomeRegions;
}

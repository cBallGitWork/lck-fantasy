import { useQueries, useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "../../../convex/_generated/api";
import { SITE_REGIONS, siteSeasonOf, type RegionKey } from "../../../shared/region";
import { deadlineIn, Loading, momentIn, rememberedView, useDeadline, useSignIn, useZone, VIEW_KEYS, weekName } from "../../parts";
import { useClock } from "../../server/useClock";
import { useLogIn } from "../pick-team-signed-out/useLogIn";
import { Chooser, type SiteRegion, type WeekRead } from "./Chooser";
import { WEEKS } from "./fixtures";
import { weekOn } from "./words";

/** No region kept: this browser hasn't played one, or kept one the site doesn't open. */
const NONE = "";

/** The region this browser last played in (VIEW_KEYS.region, kept by src/app/app.tsx), if the site opens it. */
export function keptRegion(storage?: Parameters<typeof rememberedView>[2]): RegionKey | null {
  const kept = rememberedView<RegionKey | typeof NONE>(VIEW_KEYS.region, [NONE, ...SITE_REGIONS.map(({ key }) => key)], storage);
  return kept === NONE ? null : kept;
}

/**
 * Where bare flol.gg sends a signed-in manager (spec/16): the region this browser last played, if this account has a team
 * there (a shared browser may have kept another account's region), else the first region the site opens where they have
 * one. An account with no team anywhere goes to the kept region, else the site's first.
 */
export function landingRegion(kept: RegionKey | null, withTeam: readonly RegionKey[], regions: readonly RegionKey[] = SITE_REGIONS.map(({ key }) => key)): RegionKey | undefined {
  if (kept !== null && withTeam.includes(kept)) return kept;
  return regions.find((key) => withTeam.includes(key)) ?? kept ?? regions[0];
}

/**
 * Whether each region holds this account's team: the kept region may be another account's, on a shared browser. Made once,
 * as the site's regions never change: `useQueries` resubscribes whenever its object is a new one, so a new one per draw
 * loops until React gives up (#575, #1252).
 */
const HAS_TEAM_QUERIES = Object.fromEntries(SITE_REGIONS.map(({ key, season }) => [key, { query: api.signIn.store.hasTeam, args: season }]));

/**
 * Sends a signed-in manager on to their region, loading its page. A read that fails is thrown, for the page's error. A read
 * still undefined is a Convex query not yet answered: Convex retries it while the connection is down, as on every page.
 */
function ToLastRegion() {
  const kept = keptRegion();
  const reads = useQueries(HAS_TEAM_QUERIES);
  const failed = Object.values(reads).find((read): read is Error => read instanceof Error);
  if (failed) throw failed;
  const read = SITE_REGIONS.every(({ key }) => reads[key] !== undefined);
  const to = read ? landingRegion(kept, SITE_REGIONS.filter(({ key }) => reads[key] === true).map(({ key }) => key)) : undefined;
  useEffect(() => {
    const address = SITE_REGIONS.find(({ key }) => key === to)?.address;
    if (address) window.location.replace(address);
  }, [to]);
  return <Loading />;
}

/** A region's week from the server: the week a new team is picked for, its deadline counting down, and its series. */
function useServerWeek({ key, season }: SiteRegion): WeekRead {
  const zone = useZone();
  const read = useQuery(api.signIn.frontDoor.frontDoor, season);
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, read ? { ...season, gameweek: read.gameweek } : "skip");
  const now = useClock(read?.simNow ?? null);
  const due = useDeadline({ at: new Date(read?.deadline ?? 0).toISOString(), local: "", countdown: "" }, null, now);
  if (read === null) return null;
  if (read === undefined || schedule === undefined) return undefined;
  return {
    week: weekOn(read.split, weekName(read.gameweek, siteSeasonOf(key))),
    deadline: { local: deadlineIn(read.deadline, zone, now()), countdown: due.countdown },
    // A series missing a team is a knockout slot not yet filled: it shows once both teams are known.
    series: [...schedule]
      .sort((a, b) => a.startsAt - b.startsAt)
      .flatMap(({ id, teams: [home, away], startsAt, bestOf }) => (home && away ? [{ id, when: momentIn(startsAt, zone), teams: [home, away] as const, bestOf }] : [])),
  };
}

/** The picture's weeks, with no server. */
const madeUpWeek = ({ key }: SiteRegion): WeekRead => WEEKS[key];

/**
 * Bare flol.gg on a site that opens more than one region (spec/16, One account, two regions): a visitor picks one on the
 * chooser, and a signed-in manager goes on to the region they last played. Without Convex it shows the picture's weeks.
 */
export function ChooserScreen() {
  const signIn = useSignIn();
  const logIn = useLogIn(signIn);
  const convex = Boolean(import.meta.env.VITE_CONVEX_URL);
  // Back from a log-in here, the kept guest squads are dropped first: the region's page wouldn't know it came back from one.
  if (signIn.signedIn) return signIn.droppingKept ? <Loading /> : <ToLastRegion />;
  // Until the sign-in has loaded, the bars alone: a manager would see the chooser flash before going on.
  if (convex && !signIn.signedOut) return <Loading />;
  return (
    <>
      <Chooser useWeek={convex ? useServerWeek : madeUpWeek} onLogIn={logIn.open} />
      {logIn.sheet}
    </>
  );
}

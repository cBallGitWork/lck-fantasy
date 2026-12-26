import { Navigate, useNavigate, useRouterState } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import { NEXT_SPLIT, SPLIT_OVER } from "../../fixtures/break";
import { SIGNED_IN } from "../../fixtures/competition";
import { TEAMS as TEAM_NAMES, type TeamCode } from "../../fixtures/week3";
import { browserZone, Empty, Loading, momentIn, PageFrame, useDeadline, useDevState, useFocusOnceLoaded, useSignIn, weekName, type SaveOutcome } from "../../parts";
import { PATHS } from "../../paths";
import { useBetweenSplits } from "../../server/betweenSplits";
import { teamSeries } from "../../server/liveWeek";
import { useClock } from "../../server/useClock";
import { needsNewTeam, type ServerWeek } from "../../server/week";
import { COUNTRIES, countryOfZone } from "../../../shared/countries";
import { TERMS_VERSION } from "../../../shared/legal";
import { REGION, REGION_SEASON } from "../../../shared/region";
import { COMPETITION_ID, NAME_MAX, PART_SQUAD, PLAYERS, RULES, SERIES, TEAMS, WEEK } from "./fixtures";
import { FrontDoor, Head, type FrontDoorProps, type SavedTeam } from "./FrontDoor";
import { FrontDoorBreak, type FrontDoorBreakProps } from "./FrontDoorBreak";
import { forgetGuestSquad, forgetGuestTeam, forgetInviteCode, keepGuestSquad, keepGuestTeam, keepInviteCode, onwardGo, readGuestSquad, readGuestTeam, readInviteCode, withStorage } from "./guestSquad";
import { EMPTY_SQUAD, guestPlayersOf } from "./pick";
import { newTeamOrRefused, savedOrRefused } from "./save";
import { teamOption } from "./SignUp";
import { SAVE_NOT_LIVE, WORDS } from "./words";

export { SignedOutPage } from "./SignedOutWindow";

/** The squad this browser kept, or none; a kept squad that can't be read is said, then forgotten (spec/09). */
const keptSquad = () =>
  withStorage((storage) => {
    const kept = readGuestSquad(storage, COMPETITION_ID);
    if (kept.kept === "squad") return kept.squad;
    if (kept.kept === "unreadable") {
      console.error(`The kept guest squad couldn't be read (${kept.reason}); starting empty.`);
      forgetGuestSquad(storage);
    }
    return EMPTY_SQUAD;
  }, EMPTY_SQUAD);

/** The account has a team: its guest squad, favourite team and invite have done their work. */
const forgetKept = () =>
  withStorage((storage) => {
    forgetGuestSquad(storage);
    forgetGuestTeam(storage);
    forgetInviteCode(storage);
  }, undefined);

/** The pictures' states, each opened by `?state=` in dev: a squad part-picked, and the page between the splits. */
const DEV: Record<string, { squad?: typeof PART_SQUAD; newTeam?: true; between?: Pick<FrontDoorBreakProps, "over" | "next"> }> = {
  part: { squad: PART_SQUAD },
  break: { between: { over: SPLIT_OVER, next: NEXT_SPLIT } },
  "new-team": { newTeam: true },
  "break-no-dates": { between: { over: SPLIT_OVER, next: null } },
};

/** What both front doors share: the visitor's country, the kept squad and favourite team, each kept again as it changes. */
function useGuest() {
  const dev = useDevState(DEV)?.squad;
  return {
    // The part-picked picture has the Jungle's slot in play.
    ...(dev && { initialInPlay: "jng" as const }),
    signIn: useSignIn(),
    countries: COUNTRIES,
    country: countryOfZone(browserZone()),
    initialSquad: dev ?? keptSquad(),
    onSquad: (squad: SavedTeam["squad"]) => withStorage((storage) => keepGuestSquad(storage, COMPETITION_ID, squad), undefined),
    initialFavourite: withStorage(readGuestTeam, null),
    onFavourite: (team: string) => withStorage((storage) => keepGuestTeam(storage, team), undefined),
  };
}

/** The split's budget and rules for the week a new team is picked for, its stage's raise in the budget (spec/10). */
const newTeamRules = (rules: FrontDoorProps["rules"], { rules: { squad, raise } }: ServerWeek): FrontDoorProps["rules"] => ({ ...rules, squad, budget: rules.budget === null || raise === null ? null : rules.budget + raise });

/** The page while the players load, or with none to pick once the season's deadlines have all gone. */
function Shut({ loading }: { loading: boolean }) {
  useFocusOnceLoaded();
  return (
    <PageFrame screen="pick-team-signed-out" account={null}>
      <Head />
      {loading ? <Loading label={WORDS.loading} /> : <Empty title={WORDS.shut} line={WORDS.shutLine} />}
    </PageFrame>
  );
}

/**
 * The front door on the server (spec/09; Craig, 10 Dec 2026): its players, prices, teams and deadline
 * read from `frontDoor`, the week's series from `weekSchedule`, each one's season points and Owned % from `seasonStats` (#678), and Save team
 * calls `saveNewTeam`. A signed-in account that already has a team goes
 * to Pick Team, its guest squad dropped (spec/09, Signing in again). A league link opened on the way
 * sends the manager on to Join a league with its code in instead (spec/08, Private leagues). A closed
 * test's invite link (`/invite/$code`) opens it too, its code kept for Save team to send (spec/10). Between the splits
 * nobody can pick, so until picking opens a visitor goes to the landing page and a signed-in manager with no team gets the break's page (spec/09). A manager with no team for the split picks his next one here (spec/03).
 */
function ServerFrontDoor() {
  const guest = useGuest();
  const navigate = useNavigate();
  const linkedInvite = useRouterState({
    select: ({ matches }) => {
      const match = matches.at(-1);
      return match?.routeId === PATHS.invite ? match.params.code : undefined;
    },
  });
  useEffect(() => {
    if (linkedInvite) withStorage((storage) => keepInviteCode(storage, linkedInvite), undefined);
  }, [linkedInvite]);
  const between = useBetweenSplits(browserZone());
  const read = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  // Once Save team is pressed, the account's new team is the cheer's to announce, not hasTeam's.
  const [saving, setSaving] = useState(false);
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, read ? { ...REGION_SEASON, gameweek: read.gameweek } : "skip");
  const hasTeam = useQuery(api.signIn.store.hasTeam, guest.signIn.signedIn && !saving ? REGION_SEASON : "skip");
  const saveNewTeam = useMutation(api.signIn.store.saveNewTeam);
  const onward = useCallback(() => void navigate(withStorage(onwardGo, { to: PATHS.pickTeam })), [navigate]);
  // A new split wipes his team, and he picks the next one here (spec/03). While it is being saved, and its cheer shows, the page stays.
  const week = useQuery(api.squads.weekStore.myWeek, hasTeam === true ? REGION_SEASON : "skip");
  const saveSplitTeam = useMutation(api.squads.splitBreakStore.saveSplitTeam);
  const [renewing, setRenewing] = useState<ServerWeek | null>(null);
  const anew = renewing ?? (week && needsNewTeam(week) ? week : null);
  const leaving = hasTeam === true && week !== undefined && anew === null;
  useEffect(() => {
    if (!leaving) return;
    forgetKept();
    onward();
  }, [leaving, onward]);

  const stats = useQuery(api.gameweeks.weekStats.seasonStats, REGION_SEASON);
  const players = useMemo(() => (read ? guestPlayersOf(read.picks, stats ?? null) : []), [read, stats]);
  // The countdown to the deadline, by the sim's clock on the sim (Craig's tester, 24 Dec 2026: a deadline with no countdown).
  const now = useClock(read?.simNow ?? null);
  const due = useDeadline({ at: new Date(read?.deadline ?? 0).toISOString(), local: "", countdown: "" }, null, now);
  if (read === undefined || between === undefined || (hasTeam === true && anew === null)) return <Shut loading />;
  if (between !== null) {
    // Nobody can pick, so a visitor has nothing to do here: the landing page says when picking opens.
    if (guest.signIn.signedOut) return <Navigate to={PATHS.home} replace />;
    const { over, next, teams } = between;
    return <FrontDoorBreak {...{ over, next }} favouriteTeams={teams.map(({ id, code }) => teamOption(id, code))} initialFavourite={guest.initialFavourite} onFavourite={guest.onFavourite} signIn={guest.signIn} />;
  }
  if (read === null) return <Shut loading={false} />;
  // The list's first sort is set from its points, so it waits for them.
  if (schedule === undefined || stats === undefined) return <Shut loading />;

  const onSave = async ({ squad, answers }: SavedTeam): Promise<SaveOutcome> => {
    setSaving(true);
    const { teamName, favouriteTeam, country } = answers;
    const invite = linkedInvite ?? withStorage(readInviteCode, undefined);
    const outcome = await savedOrRefused(
      () => saveNewTeam({ ...REGION_SEASON, squad, teamName, favouriteTeam, country, agreedVersion: TERMS_VERSION, ...(invite && { invite }) }),
      browserZone(),
    );
    if ("saved" in outcome) forgetKept();
    else setSaving(false);
    return outcome;
  };
  const saveNew = async (open: ServerWeek, squad: SavedTeam["squad"]): Promise<SaveOutcome> => {
    setRenewing(open);
    const outcome = await newTeamOrRefused(() => saveSplitTeam({ ...REGION_SEASON, gameweek: open.gameweek, squad }), browserZone());
    if ("saved" in outcome) forgetKept();
    else setRenewing(null);
    return outcome;
  };
  return (
    <FrontDoor
      {...guest}
      {...(anew && { newTeam: { account: anew.teamName, onSave: (squad: SavedTeam["squad"]) => saveNew(anew, squad) } })}
      players={players}
      rules={anew ? newTeamRules(read.rules, anew) : read.rules}
      series={teamSeries(schedule, browserZone())}
      teams={[...new Set(players.map((p) => p.team))].sort()}
      favouriteTeams={read.teams.map(({ id, code }) => teamOption(id, code))}
      competition={read.split ?? REGION.name}
      week={weekName(read.gameweek)}
      deadline={{ local: momentIn(read.deadline, browserZone()), countdown: due.countdown }}
      nameMax={read.nameMax}
      onSave={onSave}
      onJoined={onward}
    />
  );
}

/** The made-up Week 4's favourite teams, by code. */
const MADE_UP_TEAMS = (Object.keys(TEAM_NAMES) as TeamCode[]).map((code) => teamOption(code, code));

/** Without Convex (dev with no deployment, tests): the made-up Week 4, and Save team stores nothing. */
export const MADE_UP: Omit<FrontDoorProps, "countries" | "country" | "initialSquad" | "initialInPlay"> = {
  ...WEEK,
  players: PLAYERS,
  rules: RULES,
  series: SERIES,
  teams: TEAMS,
  favouriteTeams: MADE_UP_TEAMS,
  nameMax: NAME_MAX,
  onSave: async () => ({ refused: SAVE_NOT_LIVE }),
};

/**
 * The front door (docs/design/approved/front-door/). The squad is kept in this browser as it changes,
 * so it is there when a sign-in comes back. Log in and Continue with Google or Discord sign in through
 * Convex Auth once its keys are set, and a signed-in Save team opens on step 2. `?state=part` opens the
 * part-picked picture, and `break` and `break-no-dates` the page between the splits, in dev.
 */
export function FrontDoorScreen() {
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpFrontDoor />;
  return <ServerFrontDoor />;
}

function MadeUpFrontDoor() {
  const guest = useGuest();
  const { between, newTeam } = useDevState(DEV) ?? {};
  if (between) return <FrontDoorBreak {...between} favouriteTeams={MADE_UP_TEAMS} initialFavourite={guest.initialFavourite} onFavourite={guest.onFavourite} signIn={guest.signIn} />;
  return <FrontDoor {...MADE_UP} {...guest} {...(newTeam && { newTeam: { account: SIGNED_IN, onSave: async () => ({ refused: SAVE_NOT_LIVE }) } })} />;
}

import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import { NEXT_SPLIT, SPLIT_OVER } from "../../fixtures/break";
import { AHEAD } from "../../fixtures/ahead";
import { SIGNED_IN } from "../../fixtures/competition";
import { TEAMS as TEAM_NAMES, type TeamCode } from "../../fixtures/week3";
import { browserZone, Empty, Loading, momentIn, PageFrame, Redirect, useDeadline, useDevState, useFocusOnceLoaded, usePageLocation, useSignIn, useZone, tabStorage, weekName, type SaveOutcome } from "../../parts";
import { BUY_SEARCH, PATHS } from "../../paths";
import { useBetweenSplits } from "../../server/betweenSplits";
import { teamSeries } from "../../server/liveWeek";
import { useClock, useTicks } from "../../server/useClock";
import { needsNewTeam, stillShutTill, type ServerWeek } from "../../server/week";
import { COUNTRIES, countryOfZone } from "../../../shared/countries";
import { TERMS_VERSION } from "../../../shared/legal";
import { REGION, REGION_SEASON } from "../../../shared/region";
import { COMPETITION_ID, NAME_MAX, PART_SQUAD, PLAYERS, RULES, SERIES, TEAMS, WEEK } from "./fixtures";
import { FrontDoor, Head, type FrontDoorProps, type SavedTeam, type SecondTeam } from "./FrontDoor";
import { FrontDoorBreak, type FrontDoorBreakProps } from "./FrontDoorBreak";
import { forgetKept, isSigningUp, keepGuestSquad, keepGuestTeam, keepInviteCode, keepSignUpAnswers, keepSigningUp, onwardGo, readGuestTeam, readInviteCode, readLinkedLeague, readSignUpAnswers, withStorage, type KeptAnswers } from "./guestSquad";
import { keptSquad } from "./keptSquad";
import { guestPlayersOf } from "./pick";
import { newTeamOrRefused, savedOrRefused } from "./save";
import { teamOption } from "./SignUp";
import { pickingOpens, SAVE_NOT_LIVE, SHUT_LINE, WORDS } from "./words";

export { SignedOutPage } from "./SignedOutWindow";

/** The pictures' states, each opened by `?state=` in dev: a squad part-picked, and the page between the splits. */
const DEV: Record<string, { squad?: typeof PART_SQUAD; joining?: FrontDoorProps["joining"]; aheadOpen?: true; newTeam?: true; between?: Pick<FrontDoorBreakProps, "over" | "next"> }> = {
  part: { squad: PART_SQUAD },
  "part-ahead": { squad: PART_SQUAD, aheadOpen: true },
  joining: { squad: PART_SQUAD, joining: { name: "Office Rift", size: 8 } },
  break: { between: { over: SPLIT_OVER, next: NEXT_SPLIT } },
  "new-team": { newTeam: true },
  "break-no-dates": { between: { over: SPLIT_OVER, next: null } },
};

/** The address's search with a card's Buy taken out, once the page has read it (#1286). */
export const withoutBuy = (now: Record<string, unknown>) => Object.fromEntries(Object.entries(now).filter(([key]) => key !== BUY_SEARCH));

/** What both front doors share: the visitor's country, the kept squad, favourite team and sign-up answers, each kept again as it changes, and
 *  who a card's Buy came back for. */
function useGuest() {
  const state = useDevState(DEV);
  const dev = state?.squad;
  // A card's Buy, opened from this page's list, comes back here for him (#1203).
  const buying = usePageLocation((at) => at.search[BUY_SEARCH]);
  const navigate = useNavigate();
  return {
    ...(state?.aheadOpen && { aheadOpen: true }),
    ...(state?.joining && { joining: state.joining }),
    ...(typeof buying === "string" && { buying, onBought: () => void navigate({ to: ".", search: withoutBuy, replace: true, resetScroll: false }) }),
    // The part-picked picture has the Jungle's slot in play.
    ...(dev && { initialInPlay: "jng" as const }),
    signIn: useSignIn(),
    countries: COUNTRIES,
    country: countryOfZone(browserZone()),
    initialSquad: dev ?? keptSquad(),
    onSquad: (squad: SavedTeam["squad"]) => withStorage((storage) => keepGuestSquad(storage, COMPETITION_ID, squad), undefined),
    initialFavourite: withStorage(readGuestTeam, null),
    onFavourite: (team: string) => withStorage((storage) => keepGuestTeam(storage, team), undefined),
    initialAnswers: readSignUpAnswers(tabStorage()),
    onAnswers: (answers: KeptAnswers) => keepSignUpAnswers(tabStorage(), answers),
    onSigningUp: (waiting: boolean) => keepSigningUp(tabStorage(), waiting),
  };
}

/** The rules for the week a new team is picked for: the front door's, its stage's raise already in the budget
 *  (spec/10), as both read the same open week; no budget under Limitless. */
const newTeamRules = (rules: FrontDoorProps["rules"], { rules: { squad, raise } }: ServerWeek): FrontDoorProps["rules"] => ({ ...rules, squad, budget: raise === null ? null : rules.budget });

/** The page while the players load, or with none to pick, its `line` saying till when: more weeks, the next season, or the next split's picking opening. */
function Shut({ loading, line }: { loading: boolean; line?: string }) {
  useFocusOnceLoaded();
  return (
    <PageFrame screen="pick-team-signed-out" account={null}>
      <Head />
      {loading ? <Loading label={WORDS.loading} /> : <Empty title={WORDS.shut} line={line} />}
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
  const zone = useZone();
  const between = useBetweenSplits(zone);
  const read = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  // Once Save team is pressed, the account's new team is the cheer's to announce, not hasTeam's.
  const [saving, setSaving] = useState(false);
  // With every stored deadline gone: whether more weeks are still to come, or the season is over (#1224).
  const shut = useQuery(api.signIn.frontDoor.signUpShut, read === null ? REGION_SEASON : "skip");
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, read ? { ...REGION_SEASON, gameweek: read.gameweek } : "skip");
  const hasTeam = useQuery(api.signIn.store.hasTeam, guest.signIn.signedIn && !saving ? REGION_SEASON : "skip");
  // A league's link opened with no team yet: whose it is, where the link names it (spec/08).
  const linkedLeague = withStorage(readLinkedLeague, undefined);
  const joining = useQuery(api.leagues.page.linkedLeague, linkedLeague === undefined ? "skip" : { ...REGION_SEASON, league: linkedLeague });
  const saveNewTeam = useMutation(api.signIn.store.saveNewTeam);
  // A manager with a team in another region starts this one on the short sheet (spec/16, One account, two regions).
  const playsElsewhere = useQuery(api.signIn.store.playsAnotherRegion, guest.signIn.signedIn ? REGION_SEASON : "skip");
  const saveSecondTeam = useMutation(api.signIn.store.saveSecondTeam);
  const onward = useCallback(() => void navigate(withStorage(onwardGo, { to: PATHS.pickTeam })), [navigate]);
  // A new split wipes his team, and he picks the next one here (spec/03). While it is being saved, and its cheer shows, the page stays.
  const week = useQuery(api.squads.weekStore.myWeek, hasTeam === true ? REGION_SEASON : "skip");
  const saveSplitTeam = useMutation(api.squads.splitBreakStore.saveSplitTeam);
  const [renewing, setRenewing] = useState<ServerWeek | null>(null);
  // The countdown to the deadline, by the sim's clock on the sim (Craig's tester, 24 Dec 2026: a deadline with no countdown),
  // and whether picking has opened, by the same clock: the server's answer, read before then, still says shut (#1212).
  const now = useClock(read?.simNow ?? null);
  const shutTill = read ? stillShutTill(read.opensAt, now()) : null;
  useTicks(shutTill ?? undefined, now);
  const anew = renewing ?? (week && needsNewTeam(week, now()) ? week : null);
  const leaving = hasTeam === true && week !== undefined && anew === null;
  useEffect(() => {
    if (!leaving) return;
    forgetKept();
    onward();
  }, [leaving, onward]);

  const stats = useQuery(api.gameweeks.weekStats.seasonStats, REGION_SEASON);
  const players = useMemo(() => (read ? guestPlayersOf(read.picks, stats ?? null) : []), [read, stats]);
  const due = useDeadline({ at: new Date(read?.deadline ?? 0).toISOString(), local: "", countdown: "" }, null, now);
  // Signed in, Save team waits to know which sheet it opens.
  const asking = guest.signIn.signedIn && !saving && playsElsewhere === undefined;
  if (read === undefined || between === undefined || asking || (hasTeam === true && anew === null)) return <Shut loading />;
  if (between !== null) {
    // Nobody can pick, so a visitor has nothing to do here: the landing page says when picking opens.
    if (guest.signIn.signedOut) return <Redirect to="home" />;
    const { over, next, teams } = between;
    return <FrontDoorBreak {...{ over, next }} favouriteTeams={teams.map(({ id, code }) => teamOption(id, code))} initialFavourite={guest.initialFavourite} onFavourite={guest.onFavourite} signIn={guest.signIn} />;
  }
  if (read === null) return shut ? <Shut loading={false} line={SHUT_LINE[shut]} /> : <Shut loading />;
  // By invite only and with none, nobody builds a squad to be turned away at Save team (spec/09): a visitor gets the landing
  // page's `Opens in spring`. A manager with a team has used his invite, so his other region's team and his next split's stay open.
  if (read.inviteOnly && !saving && !anew && playsElsewhere !== true && (linkedInvite ?? withStorage(readInviteCode, undefined)) === undefined) {
    if (guest.signIn.signedOut) return <Redirect to="home" />;
    return guest.signIn.signedIn ? <Shut loading={false} line={WORDS.inviteOnly} /> : <Shut loading />;
  }
  // In a split's last days the next one's first week is the one still open, but nobody can pick for it till its transfers open (Craig, 29 Dec 2026).
  if (shutTill !== null) return <Shut loading={false} line={pickingOpens(momentIn(shutTill, zone))} />;
  // The list's first sort is set from its points, so it waits for them.
  if (schedule === undefined || stats === undefined) return <Shut loading />;

  /** Either sheet's Save team, sent with the invite this browser keeps: the guest's squad is forgotten once it is saved. */
  const signUp = async (send: (invite: { invite?: string }) => Promise<unknown>): Promise<SaveOutcome> => {
    setSaving(true);
    const invite = linkedInvite ?? withStorage(readInviteCode, undefined);
    const outcome = await savedOrRefused(() => send(invite ? { invite } : {}), zone);
    if ("saved" in outcome) forgetKept();
    else setSaving(false);
    return outcome;
  };
  const onSave = ({ squad, answers: { teamName, favouriteTeam, country } }: SavedTeam) =>
    signUp((invite) => saveNewTeam({ ...REGION_SEASON, squad, teamName, favouriteTeam, country, agreedVersion: TERMS_VERSION, ...invite }));
  const onSecondSave = (team: SecondTeam) => signUp((invite) => saveSecondTeam({ ...REGION_SEASON, ...team, ...invite }));
  const saveNew = async (open: ServerWeek, squad: SavedTeam["squad"]): Promise<SaveOutcome> => {
    setRenewing(open);
    const outcome = await newTeamOrRefused(() => saveSplitTeam({ ...REGION_SEASON, gameweek: open.gameweek, squad }), zone);
    if ("saved" in outcome) forgetKept();
    else setRenewing(null);
    return outcome;
  };
  return (
    <FrontDoor
      {...guest}
      {...(anew && { newTeam: { account: anew.teamName, onSave: (squad: SavedTeam["squad"]) => saveNew(anew, squad) } })}
      {...(playsElsewhere === true && !anew && { secondTeam: { region: REGION.name, onSave: onSecondSave } })}
      joining={joining}
      players={players}
      rules={anew ? newTeamRules(read.rules, anew) : read.rules}
      series={teamSeries(schedule, zone)}
      teams={[...new Set(players.map((p) => p.team))].sort()}
      favouriteTeams={read.teams.map(({ id, code }) => teamOption(id, code))}
      competition={read.split ?? REGION.name}
      week={weekName(read.gameweek)}
      deadline={{ local: momentIn(read.deadline, zone), countdown: due.countdown }}
      nameMax={read.nameMax}
      // Back signed in from Save team's sign-in, once the account is known to have no team.
      signingUp={hasTeam === false && guest.signIn.backFromSignIn === true && isSigningUp(tabStorage())}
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
  ahead: AHEAD,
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

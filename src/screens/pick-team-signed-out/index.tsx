import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import { COUNTRIES } from "../../fixtures/managers";
import { TEAMS as TEAM_NAMES, type TeamCode } from "../../fixtures/week3";
import { browserZone, Empty, Loading, momentIn, PageFrame, useDeadline, useDevState, useFocusOnceLoaded, useSignIn, weekName, type SaveOutcome } from "../../parts";
import { PATHS } from "../../paths";
import { teamSeries } from "../../server/liveWeek";
import { useClock } from "../../server/useClock";
import { TERMS_VERSION } from "../../../shared/legal";
import { REGION, REGION_SEASON } from "../../../shared/region";
import { COMPETITION_ID, NAME_MAX, PART_SQUAD, PLAYERS, RULES, SERIES, TEAMS, WEEK } from "./fixtures";
import { FrontDoor, Head, type FrontDoorProps, type SavedTeam } from "./FrontDoor";
import { forgetGuestSquad, forgetGuestTeam, forgetInviteCode, keepGuestSquad, keepGuestTeam, keepInviteCode, onwardGo, readGuestSquad, readGuestTeam, readInviteCode, withStorage } from "./guestSquad";
import { countryFrom, EMPTY_SQUAD, guestPlayerOf } from "./pick";
import { savedOrRefused } from "./save";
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

/** What both front doors share: the visitor's country, the kept squad and favourite team, each kept again as it changes. */
function useGuest() {
  const dev = useDevState({ part: PART_SQUAD });
  return {
    // The part-picked picture has the Jungle's slot in play.
    ...(dev && { initialInPlay: "jng" as const }),
    signIn: useSignIn(),
    countries: COUNTRIES,
    country: countryFrom(typeof navigator === "undefined" ? undefined : navigator.language, COUNTRIES),
    initialSquad: dev ?? keptSquad(),
    onSquad: (squad: SavedTeam["squad"]) => withStorage((storage) => keepGuestSquad(storage, COMPETITION_ID, squad), undefined),
    initialFavourite: withStorage(readGuestTeam, null),
    onFavourite: (team: string) => withStorage((storage) => keepGuestTeam(storage, team), undefined),
  };
}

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
 * read from `frontDoor`, the week's series from `weekSchedule`, and Save team calls `saveNewTeam`. Points and Owned % show `–` and the list
 * sorts by price until the server keeps them (#678). A signed-in account that already has a team goes
 * to Pick Team, its guest squad dropped (spec/09, Signing in again). A league link opened on the way
 * sends the manager on to Join a league with its code in instead (spec/08, Private leagues). A closed
 * test's invite link (`/invite/$code`) opens it too, its code kept for Save team to send (spec/10).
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
  const read = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  // Once Save team is pressed, the account's new team is the cheer's to announce, not hasTeam's.
  const [saving, setSaving] = useState(false);
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, read ? { ...REGION_SEASON, gameweek: read.gameweek } : "skip");
  const hasTeam = useQuery(api.signIn.store.hasTeam, guest.signIn.signedIn && !saving ? REGION_SEASON : "skip");
  const saveNewTeam = useMutation(api.signIn.store.saveNewTeam);
  const onward = useCallback(() => void navigate(withStorage(onwardGo, { to: PATHS.pickTeam })), [navigate]);
  useEffect(() => {
    if (hasTeam !== true) return;
    forgetKept();
    onward();
  }, [hasTeam, onward]);

  const players = useMemo(() => read?.picks.map(guestPlayerOf) ?? [], [read]);
  // The countdown to the deadline, by the sim's clock on the sim (Craig's tester, 24 Dec 2026: a deadline with no countdown).
  const now = useClock(read?.simNow ?? null);
  const due = useDeadline({ at: new Date(read?.deadline ?? 0).toISOString(), local: "", countdown: "" }, null, now);
  if (read === undefined || hasTeam === true) return <Shut loading />;
  if (read === null) return <Shut loading={false} />;
  if (schedule === undefined) return <Shut loading />;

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
  return (
    <FrontDoor
      {...guest}
      players={players}
      rules={read.rules}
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
 * part-picked picture, in dev.
 */
export function FrontDoorScreen() {
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpFrontDoor />;
  return <ServerFrontDoor />;
}

function MadeUpFrontDoor() {
  return <FrontDoor {...MADE_UP} {...useGuest()} />;
}

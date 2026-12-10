import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../../convex/_generated/api";
import { TEAMS as TEAM_NAMES, type TeamCode } from "../../fixtures/week3";
import { browserStorage, browserZone, Empty, Loading, momentIn, PageFrame, PageHead, useDevState, useSignIn, weekName } from "../../parts";
import { PATHS } from "../../paths";
import { COUNTRIES, countryOfZone } from "../../../shared/countries";
import { TERMS_VERSION } from "../../../shared/legal";
import { REGION, SEASON_DATA } from "../../../shared/region";
import { COMPETITION_ID, NAME_MAX, NEXT, PART_SQUAD, PLAYERS, RULES, TEAMS, WEEK } from "./fixtures";
import { FrontDoor, type FrontDoorProps, type SavedTeam } from "./FrontDoor";
import { forgetGuestSquad, keepGuestSquad, readGuestSquad } from "./guestSquad";
import type { Squad, SquadSettings } from "../../../convex/squads/squad";
import { EMPTY_SQUAD, guestPlayerOf, keptToday, type GuestPlayer } from "./pick";
import { savedOrRefused, type SaveOutcome } from "./save";
import { teamOption } from "./SignUp";
import { SAVE_NOT_LIVE, WORDS } from "./words";

/** The season the front door signs up to: the region's, from its data. */
const SEASON = { competition: REGION.name, year: SEASON_DATA.year };

/** Runs `run` on the browser's storage; where it is blocked (a private window), says so and goes on. */
function withStorage<T>(run: (storage: Storage) => T, otherwise: T): T {
  const storage = browserStorage();
  if (storage === undefined) return otherwise;
  try {
    return run(storage);
  } catch (error) {
    console.error("The guest squad can't be kept in this browser:", error);
    return otherwise;
  }
}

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

const forgetKept = () => withStorage(forgetGuestSquad, undefined);

/** The kept squad against today's list (spec/09): a player who has left comes back as an empty place;
 *  an impossible squad starts the pick fresh, and is said, then forgotten, once, after the render.
 *  Until the season's rules load (`settings` undefined) the squad is left as kept, judged by nothing. */
export function useKeptToday(squad: Squad, players: readonly GuestPlayer[], settings: SquadSettings | undefined): Squad {
  const today = useMemo(() => (settings === undefined ? squad : keptToday(squad, players, settings)), [squad, players, settings]);
  const impossible = today === null;
  useEffect(() => {
    if (!impossible) return;
    console.error("The kept guest squad can't be a squad today; starting empty.");
    forgetKept();
  }, [impossible]);
  return today ?? EMPTY_SQUAD;
}

/** What both front doors share: the visitor's country, the kept squad, kept again on each change. */
function useGuest() {
  const dev = useDevState({ part: PART_SQUAD });
  return {
    signIn: useSignIn(),
    countries: COUNTRIES,
    country: countryOfZone(browserZone()),
    initialSquad: dev ?? keptSquad(),
    onSquad: (squad: SavedTeam["squad"]) => withStorage((storage) => keepGuestSquad(storage, COMPETITION_ID, squad), undefined),
  };
}

/** The page while the players load, or with none to pick once the season's deadlines have all gone. */
function Shut({ loading }: { loading: boolean }) {
  return (
    <PageFrame screen="pick-team-signed-out" account={null}>
      <PageHead title={WORDS.title} hangul={WORDS.hangul} />
      {loading ? <Loading label={WORDS.loading} /> : <Empty title={WORDS.shut} line={WORDS.shutLine} />}
    </PageFrame>
  );
}

/**
 * The front door on the server (spec/09; Craig, 10 Dec 2026): its players, prices, teams and deadline
 * read from `frontDoor`, and Save team calls `saveNewTeam`. Points and Owned % show `–` and the list
 * sorts by price until the server keeps them (#678). A signed-in account that already has a team goes
 * to Pick Team, its guest squad dropped (spec/09, Signing in again).
 */
function ServerFrontDoor() {
  const guest = useGuest();
  const navigate = useNavigate();
  const read = useQuery(api.signIn.frontDoor.frontDoor, SEASON);
  // Once Save team is pressed, the account's new team is the cheer's to announce, not hasTeam's.
  const [saving, setSaving] = useState(false);
  const hasTeam = useQuery(api.signIn.store.hasTeam, guest.signIn.signedIn && !saving ? SEASON : "skip");
  const saveNewTeam = useMutation(api.signIn.store.saveNewTeam);
  const toPickTeam = useCallback(() => void navigate({ to: PATHS.pickTeam }), [navigate]);
  useEffect(() => {
    if (hasTeam !== true) return;
    forgetKept();
    toPickTeam();
  }, [hasTeam, toPickTeam]);

  const players = useMemo(() => read?.picks.map(guestPlayerOf) ?? [], [read]);
  const initialSquad = useKeptToday(guest.initialSquad, players, read?.rules.squad);
  if (read === undefined || hasTeam === true) return <Shut loading />;
  if (read === null) return <Shut loading={false} />;

  const onSave = async ({ squad, answers }: SavedTeam): Promise<SaveOutcome> => {
    setSaving(true);
    const { teamName, favouriteTeam, country } = answers;
    const outcome = await savedOrRefused(() => saveNewTeam({ ...SEASON, squad, teamName, favouriteTeam, country, agreedVersion: TERMS_VERSION }), browserZone());
    if ("saved" in outcome) forgetKept();
    else setSaving(false);
    return outcome;
  };
  return (
    <FrontDoor
      {...guest}
      initialSquad={initialSquad}
      players={players}
      rules={read.rules}
      next={{}}
      teams={[...new Set(players.map((p) => p.team))].sort()}
      favouriteTeams={read.teams.map(({ id, code }) => teamOption(id, code))}
      competition={read.split ?? REGION.name}
      week={weekName(read.gameweek)}
      deadline={{ local: momentIn(read.deadline, browserZone()) }}
      nameMax={read.nameMax}
      onSave={onSave}
      onJoined={toPickTeam}
    />
  );
}

/** The made-up Week 4's favourite teams, by code. */
const MADE_UP_TEAMS = (Object.keys(TEAM_NAMES) as TeamCode[]).map((code) => teamOption(code, code));

/** Without Convex (dev with no deployment, tests): the made-up Week 4, and Save team stores nothing. */
export const MADE_UP: Omit<FrontDoorProps, "countries" | "country" | "initialSquad"> = {
  ...WEEK,
  players: PLAYERS,
  rules: RULES,
  next: NEXT,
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
  const guest = useGuest();
  const initialSquad = useKeptToday(guest.initialSquad, PLAYERS, RULES.squad);
  return <FrontDoor {...MADE_UP} {...guest} initialSquad={initialSquad} />;
}

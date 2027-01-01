// A guest's squad, kept in this browser until sign-up (spec/09-onboarding.md, Picking as a guest).
// It is only kept, never entered or scored: sign-up turns it into an entry (convex/signIn).
// Their favourite team, asked first, is kept beside it.
// A league's link a guest opened is kept too, so Join a league opens with its code once they have a team (spec/08),
// and a closed test's invite, so Save team sends its code after the trip to Google or Discord (spec/10).
import { PLAYER_ROLES, STARTER_SLOTS, type Pick, type Squad, type SquadPick } from "../../../convex/squads/squad";
import { REGION } from "../../../shared/region";
import { browserStorage, tabStorage, type TabStorage } from "../../parts";
import { leagueJoinGo, PATHS, type Go } from "../../paths";

/** A region's own keys, by its name (`LCK`): its guest squad's and favourite team's in the browser, its wait for a sign-in and the sign-up's answers in the tab. */
export const keysOf = (region: string) => ({ squad: `flol.guestSquad.${region}`, team: `flol.guestTeam.${region}`, signingUp: `flol.signingUp.${region}`, answers: `flol.signUpAnswers.${region}` });
const KEYS = keysOf(REGION.name);

/** The browser storage key the guest's squad is kept under, one a region, so an LEC squad never replaces an LCK one. */
export const GUEST_SQUAD_KEY = KEYS.squad;

/** The competition a region's guest squad is kept for: its season as the server's calls name it. */
export const competitionIdOf = ({ competition, year }: { competition: string; year: number }) => `${competition}-${year}`;

/** What is kept: the squad, part-picked or whole, and the competition it was picked for. */
interface KeptSquad {
  competitionId: string;
  squad: Squad;
}

type GuestSquadRead =
  | { kept: "squad"; squad: Squad }
  /** Nothing kept, or a squad picked for another competition, which can't be used in this one. */
  | { kept: "none" }
  /** Something is kept but isn't a squad: the caller reports it, then forgets it. */
  | { kept: "unreadable"; reason: string };

/** Keep the guest's squad, replacing any kept before. */
export function keepGuestSquad(storage: Storage, competitionId: string, squad: Squad): void {
  const kept: KeptSquad = { competitionId, squad };
  storage.setItem(GUEST_SQUAD_KEY, JSON.stringify(kept));
}

/** The squad a guest kept for this competition, in the page's region unless another is named (`LEC`). */
export function readGuestSquad(storage: Storage, competitionId: string, region: string = REGION.name): GuestSquadRead {
  const raw = storage.getItem(keysOf(region).squad);
  if (raw === null) return { kept: "none" };
  let kept: unknown;
  try {
    kept = JSON.parse(raw);
  } catch (error) {
    return { kept: "unreadable", reason: `not JSON: ${String(error)}` };
  }
  if (!isKeptSquad(kept)) return { kept: "unreadable", reason: "not a kept squad" };
  if (kept.competitionId !== competitionId) return { kept: "none" };
  return { kept: "squad", squad: kept.squad };
}

/** Forget the kept squad: once it has become an entry, or when it can't be read. */
export function forgetGuestSquad(storage: Storage): void {
  storage.removeItem(GUEST_SQUAD_KEY);
}

// `Pick` here is a squad's pick, so the storage's three calls are named in full.
type CodeStorage = { getItem: Storage["getItem"]; setItem: Storage["setItem"]; removeItem: Storage["removeItem"] };

/** The browser storage key the guest's favourite team is kept under, one a region: the front door asks it first, and
 *  sign-up starts on it after the trip to Google or Discord (spec/09, Signing up). */
export const GUEST_TEAM_KEY = KEYS.team;

/** Keep the favourite team picked, by its option's value. */
export function keepGuestTeam(storage: CodeStorage, team: string): void {
  storage.setItem(GUEST_TEAM_KEY, team);
}

/** The favourite team this browser kept; none before one is picked. */
export const readGuestTeam = (storage: CodeStorage): string | null => storage.getItem(GUEST_TEAM_KEY);

/** Forget the kept favourite team: its manager has a team. */
export function forgetGuestTeam(storage: CodeStorage): void {
  storage.removeItem(GUEST_TEAM_KEY);
}

/** The tab's storage key saying Save team is waiting for its sign-in, one a region. */
export const SIGNING_UP_KEY = KEYS.signingUp;

/** As the tab leaves for Google or Discord: whether it is Save team that sent it, so the page opens on step 2 when it is back
 *  signed in (spec/09, Signing up), and not after Log in, which stays on the page (Signing in again). */
export function keepSigningUp(storage: TabStorage | undefined, waiting: boolean): void {
  if (waiting) storage?.setItem(SIGNING_UP_KEY, "true");
  else storage?.removeItem(SIGNING_UP_KEY);
}

/** Save team is waiting for its sign-in. */
export const isSigningUp = (storage: TabStorage | undefined): boolean => (storage?.getItem(SIGNING_UP_KEY) ?? null) !== null;

/** What the sign-up windows were told, besides the favourite team, which is kept with the squad. */
export interface KeptAnswers {
  teamName: string;
  country: string;
  ticked: boolean;
}

/** Keep the sign-up's answers in this tab, so a reload or a second trip to Google or Discord loses none of them. */
export function keepSignUpAnswers(storage: TabStorage | undefined, { teamName, country, ticked }: KeptAnswers): void {
  storage?.setItem(KEYS.answers, JSON.stringify({ teamName, country, ticked } satisfies KeptAnswers));
}

/** The sign-up's answers this tab kept; none before one is given, or where what is kept can't be read, which is logged. */
export function readSignUpAnswers(storage: TabStorage | undefined): KeptAnswers | undefined {
  const raw = storage?.getItem(KEYS.answers) ?? null;
  if (raw === null) return undefined;
  try {
    const kept: unknown = JSON.parse(raw);
    if (isObject(kept) && typeof kept.teamName === "string" && typeof kept.country === "string" && typeof kept.ticked === "boolean") return { teamName: kept.teamName, country: kept.country, ticked: kept.ticked };
    console.error("The kept sign-up answers aren't answers.");
  } catch (error) {
    console.error("The kept sign-up answers can't be read:", error);
  }
  return undefined;
}

/** The browser storage key a league link's code is kept under while its guest signs up: a league is one region's. */
export const GUEST_LEAGUE_KEY = `flol.guestLeagueCode.${REGION.name}`;

/** The league that link named, by its address, for Pick your squad to say he is joining it. */
export const GUEST_LINKED_LEAGUE_KEY = `flol.guestLinkedLeague.${REGION.name}`;

/** Keep the code of the league link a visitor with no team opened (spec/08, Private leagues), and the league where the link names it. */
export function keepLeagueCode(storage: CodeStorage, code: string, league?: string): void {
  storage.setItem(GUEST_LEAGUE_KEY, code);
  if (league === undefined) storage.removeItem(GUEST_LINKED_LEAGUE_KEY);
  else storage.setItem(GUEST_LINKED_LEAGUE_KEY, league);
}

/** The league a kept link named; none with no link kept, or an older one that holds a code alone. */
export const readLinkedLeague = (storage: CodeStorage): string | undefined => storage.getItem(GUEST_LINKED_LEAGUE_KEY) ?? undefined;

/** Forget the kept code: Join a league has opened with it. */
export function forgetLeagueCode(storage: CodeStorage): void {
  storage.removeItem(GUEST_LEAGUE_KEY);
  storage.removeItem(GUEST_LINKED_LEAGUE_KEY);
}

/** Where a manager goes once they have a team: Join a league with a kept link's code in, else Pick Team (spec/08, spec/09). */
export function onwardGo(storage: CodeStorage): Go {
  const code = storage.getItem(GUEST_LEAGUE_KEY);
  return code ? leagueJoinGo(code) : { to: PATHS.pickTeam };
}

/** The browser storage key an invite link's code is kept under: one for every region, as one invite is. */
export const INVITE_KEY = "flol.inviteCode";

/** Keep the code of the invite link this visitor opened, replacing any kept before. */
export function keepInviteCode(storage: CodeStorage, code: string): void {
  storage.setItem(INVITE_KEY, code);
}

/** The kept invite's code, for Save team to send; none with no invite link opened. */
export const readInviteCode = (storage: CodeStorage): string | undefined => storage.getItem(INVITE_KEY) ?? undefined;

/** Forget the kept invite: its account has a team. */
export function forgetInviteCode(storage: CodeStorage): void {
  storage.removeItem(INVITE_KEY);
}

/** Runs `run` on the browser's storage; where it is blocked (a private window), says so and goes on. */
export function withStorage<T>(run: (storage: Storage) => T, otherwise: T): T {
  const storage = browserStorage();
  if (storage === undefined) return otherwise;
  try {
    return run(storage);
  } catch (error) {
    console.error("A guest's squad, favourite team, league link or invite can't be kept in this browser:", error);
    return otherwise;
  }
}

/** The account has a team in `region` (the page's, unless named): its guest squad, favourite team, sign-up answers and wait for a sign-in there
 *  have done their work, and the invite too unless `invite` is false, as another region's new team may still want it (spec/09, Signing in again). */
export function forgetKept(region: string = REGION.name, invite = true): void {
  const keys = keysOf(region);
  tabStorage()?.removeItem(keys.signingUp);
  tabStorage()?.removeItem(keys.answers);
  withStorage((storage) => {
    storage.removeItem(keys.squad);
    storage.removeItem(keys.team);
    if (invite) forgetInviteCode(storage);
  }, undefined);
}

const isObject =(value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const ROLES: readonly unknown[] = [...PLAYER_ROLES, "coach"];
const SLOTS: readonly unknown[] = STARTER_SLOTS;

const isPick = (value: unknown): value is Pick =>
  isObject(value) && typeof value.id === "string" && typeof value.teamId === "string" && ROLES.includes(value.role);

const isSquadPick = (value: unknown): value is SquadPick =>
  isObject(value) && SLOTS.includes(value.slot) && isPick(value.pick);

function isKeptSquad(value: unknown): value is KeptSquad {
  if (!isObject(value) || typeof value.competitionId !== "string" || !isObject(value.squad)) return false;
  const { starters, bench } = value.squad;
  return Array.isArray(starters) && starters.every(isSquadPick) && Array.isArray(bench) && bench.every(isPick);
}

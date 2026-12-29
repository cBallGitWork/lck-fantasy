// The server's settings (convex/settings/page.ts's mySettings) as the page's shapes, and the page's settings as Save
// sends them. Pure, so each is tested without a deployment.
import type { FunctionArgs, FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { SettingsRefusal } from "../../../convex/settings/page";
import type { TeamCode } from "../../fixtures/week3";
import { momentIn, refusalLine } from "../../parts";
import { leagueName } from "../../server/leagues";
import { BROWSER, type Account, type DeleteRow, type SettingsValues, type ThemeChoice } from "./settings";
import { followCounts, leagueList, nameTooLong, passesTo, ranksIn, SAVE_FAILED, SAVE_REFUSED, savesTill, weeksPoints, WORDS } from "./words";

export type MySettings = NonNullable<FunctionReturnType<typeof api.settings.page.mySettings>>;

type SentSettings = Omit<FunctionArgs<typeof api.settings.page.saveSettings>, "competition" | "year">;

/** Convex Auth's provider ids, as the Account tab names them. */
const PROVIDERS: Record<string, Account["provider"]> = { google: "Google", discord: "Discord" };

/** What the manager has saved, the theme as this browser keeps it (spec/12: browser storage). No banner: none shows. */
export const savedOf = (mine: MySettings, theme: ThemeChoice): SettingsValues => ({
  teamName: mine.teamName,
  banner: "",
  favouriteTeam: mine.favouriteTeam as TeamCode,
  country: mine.country,
  timeZone: mine.timeZone ?? BROWSER,
  theme,
  deadlineReminder: mine.deadlineReminder,
  weeklyRecap: mine.weeklyRecap,
});

/** The page's settings as Save sends them: the browser's zone as none. The theme stays in this browser. */
export const sentOf = ({ teamName, favouriteTeam, country, timeZone, deadlineReminder, weeklyRecap }: SettingsValues): SentSettings => ({
  teamName,
  favouriteTeam,
  country,
  timeZone: timeZone === BROWSER ? null : timeZone,
  deadlineReminder,
  weeklyRecap,
});

/** The sign-in's email and provider; throws on an account Convex Auth keeps neither for, as no signed-in one is. */
export function accountOf({ email, provider }: Pick<MySettings, "email" | "provider">): Account {
  const named = provider === null ? undefined : PROVIDERS[provider];
  if (email === null || named === undefined) throw new Error(`The account's sign-in reads ${email ?? "no email"} from ${provider ?? "no provider"}.`);
  return { email, provider: named };
}

/** What the Delete sheet lists, from the server's rows: the team and squad, its weeks and points, its leagues, the
 *  person's follows, and each private league with who it passes to; another region's league is the account's alone. */
export function deleteRowsOf({ weeks, leagues, following, followers, made }: MySettings["deleting"]): DeleteRow[] {
  const general = leagues.filter((league) => league.kind !== "private");
  return [
    { what: WORDS.teamAndSquad },
    { what: WORDS.pointsAndHistory, ...(weeks !== null && { detail: weeksPoints(weeks.from, weeks.to, weeks.points) }) },
    { what: ranksIn(leagues.length), detail: leagueList(general.map(leagueName), leagues.length - general.length) },
    { what: WORDS.follows, detail: followCounts(following, followers), account: true },
    ...made.map(({ name, heir, here }) => ({ what: name, detail: heir === null ? WORDS.leagueGoes : passesTo(heir), ...(!here && { account: true as const }) })),
  ];
}

/** The zones on offer, with the manager's own where the list lacks it, so the picker shows what is saved. */
export const zonesWith = (zones: readonly string[], saved: string) => (saved === BROWSER || zones.includes(saved) ? [...zones] : [...zones, saved]);

/** Why the server refused a Save, its times in `zone`. */
export function refusedLine(refusal: SettingsRefusal, zone: string): string {
  if (refusal.rule === "tooManyWrites") return savesTill(momentIn(refusal.retryAt, zone));
  if (refusal.rule === "nameTooLong") return nameTooLong(refusal.max);
  return refusalLine(refusal, SAVE_REFUSED, SAVE_FAILED);
}

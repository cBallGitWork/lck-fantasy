// The admin section's words: read by the admin alone, never a player.
import type { AdminRefusal } from "../../../convex/admin/access";
import { HEADS, plural, weekOfSeason } from "../../parts";
import type { AlertKind } from "../../../convex/admin/alertKinds";
import type { StreamPlatform, StreamRefusal } from "../../../convex/world/streams";

/** The section's tabs, by id. */
export const TABS = ["Sim", "Alerts", "Report", "Lines", "TopUps", "Streams"] as const;
export type AdminTab = (typeof TABS)[number];

/** The word each tab shows. */
export const TAB_NAMES: Record<AdminTab, string> = {
  Sim: "Sim",
  Alerts: "Alerts",
  Report: "Report",
  Lines: "Cheer lines",
  TopUps: "Top-ups",
  Streams: "Streams",
};

export const WORDS = {
  noConvex: "Not connected to Convex: VITE_CONVEX_URL is empty.",
  /** Why the admin section is shut: `notAdmin` names the account, to add to the deployment's setting. */
  refused: (refusal: AdminRefusal): string => {
    switch (refusal.rule) {
      case "signedOut":
        return "Sign in as an admin.";
      case "noAdminsSet":
        return "This deployment names no admin: add ADMIN_ACCOUNTS in Convex.";
      case "notAdmin":
        return `Not an admin. To make this account one, add ${refusal.account} to ADMIN_ACCOUNTS in Convex.`;
    }
  },
  /** `Sign in with Google`, from Convex Auth's id `google`. */
  signInWith: (provider: string) => `Sign in with ${provider.charAt(0).toUpperCase()}${provider.slice(1)}`,
  failed: "That didn't work",
  notSim: "This is the real site: its clock is the real time.",
  notStarted: "No season is loaded: run npm run sim:load.",
  simDate: "Sim date",
  nextDay: "Next day",
  weekEnd: "End of week",
  playToEnd: "Play to end",
  testManagers: "Test managers",
  start: "Start",
  /** `50 test managers are signing up.` */
  started: (managers: number) => (managers === 1 ? "1 test manager is signing up." : `${managers} test managers are signing up.`),
  wipe: "Wipe",
  wipeTitle: "Wipe this run?",
  wipeLine: "Every team, league, point, price and game in it goes for good, yours too. Load the season again before the next Start.",
  wiping: "Wiping the run.",
  pressing: "Working…",
  noGamesLeft: "No games left",
  /** A second press from a moment another press had already played past. */
  ignored: "Ignored: another press had already played that day.",
  /** `2 games replaying`: the keys wait until they're final. */
  replaying: (games: number) => `${plural(games, "game")} replaying`,
  /** `Thu 15 Jan: 2 series played, Week 1 deadline passed`. */
  played: (day: string, series: number, deadlines: number[]) => {
    const passed = deadlines.length === 0 ? "" : `, ${deadlines.map((week) => weekOfSeason(week)).join(", ")} deadline${deadlines.length === 1 ? "" : "s"} passed`;
    return `${day}: ${series} series played${passed}`;
  },
  noAlerts: "No alerts",
  kind: {
    feedDown: "Feed down",
    noLaneOpponent: "No lane opponent",
    pointsMismatch: "Points mismatch",
    pageError: "Page error",
    fetchFailed: "Stats fetch failed",
    noNewGames: "No new games",
    noMatchData: "No Leaguepedia page",
    unplacedGame: "Game not in a series",
    unknownTeam: "Team not known",
    priceMove: "Price move failed",
    weekStuck: "Week not finishing",
    priceKept: "Price kept for played week",
    noNationality: "Player has no flag",
    testManagerRefused: "Test manager save refused",
  } satisfies Record<AlertKind, string>,
  closedAlert: "Closed",
  close: "Close",
  noSeason: "No season loaded",
  seasonPicker: "Season",
  /** A season in the Report's picker: `2027`, or `2026 (sim)` for the simulated one. */
  seasonOption: (year: number, sim: boolean) => (sim ? `${year} (sim)` : String(year)),
  openAlerts: "Open alerts",
  /** Those of no season, such as a page that broke. */
  siteAlerts: "Open alerts of no season",
  mismatches: "Points mismatches",
  mismatchesNote: "every one raised, open or closed",
  prices: "Prices",
  role: HEADS.role,
  first: "Start",
  end: "End",
  /** `Faker ₩18.5m`. */
  priced: (name: string, money: string) => `${name} ${money}`,
  dearestCheapest: "dearest, cheapest",
  weeks: "Moves",
  /** `Week 2: 3 up, 1 down`. */
  week: (gameweek: number, rises: number, falls: number) => `${weekOfSeason(gameweek)}: ${rises} up, ${falls} down`,
  risers: "Biggest risers",
  fallers: "Biggest fallers",
  none: "None",
  noLines: "No lines yet",
  loadDrafts: "Load drafts",
  /** `50 drafts added.` */
  loaded: (drafts: number) => `${plural(drafts, "draft")} added.`,
  /** `3 of 50 approved` */
  approvedOf: (approved: number, all: number) => `${approved} of ${all} approved`,
  approve: "Approve",
  approved: "Approved",
  kindHead: "Kind",
  fits: "Fits",
  line: "Line",
  weight: "Weight",
  addLine: "Add line",
  added: "Added, waiting for approval.",
  /** `Next: Week 3, deadline Wed 20 Jan 7:45am`. */
  nextWeek: (gameweek: number, deadline: string) => `Next: ${weekOfSeason(gameweek)}, deadline ${deadline}`,
  noDeadlineLeft: "Every deadline has passed.",
  /** `Top up Week 3`. */
  topUp: (gameweek: number) => `Top up ${weekOfSeason(gameweek)}`,
  topUpTitle: (gameweek: number) => `Top up ${weekOfSeason(gameweek)}?`,
  topUpLine: (gameweek: number) => `Every manager's free transfers go up to the cap for ${weekOfSeason(gameweek)}. It can't be undone.`,
  /** `Week 3 topped up.` */
  toppedUpWeek: (gameweek: number) => `${weekOfSeason(gameweek)} topped up.`,
  toppedUp: "Topped up",
  noStreams: "No streams yet: Live and Home have nothing to play.",
  streamName: "Name",
  language: "Language",
  languageCode: "Code",
  platform: "Platform",
  channel: "Channel",
  /** What each platform's channel is: the embed plays a Twitch login, or a YouTube channel's id. */
  channelShape: { Twitch: "login, as lck", YouTube: "channel id, UC…" } satisfies Record<StreamPlatform, string>,
  official: "Official",
  coStreamer: "Co-streamer",
  addStream: "Add stream",
  saveStream: "Save stream",
  edit: "Edit",
  remove: "Remove",
  streamAdded: "Stream added.",
  streamSaved: "Stream saved.",
  streamRemoved: "Stream removed.",
  streamRefused: (refusal: StreamRefusal): string => {
    switch (refusal.rule) {
      case "noName":
        return "Give the stream a name.";
      case "noLanguage":
        return "Give the stream its language and its code, as 한국어 and ko.";
      case "badChannel":
        return refusal.platform === "Twitch" ? "A Twitch channel is its login alone, as lck, not its address." : "A YouTube channel is its id, UC and 22 more, from its About page; not its @handle.";
    }
  },
} as const;

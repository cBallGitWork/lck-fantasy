// The admin section's words: read by the admin alone, never a player.
import type { AdminRefusal } from "../../../convex/admin/access";
import type { ForfeitRefusal } from "../../../convex/admin/forfeits";
import type { PlayerMoveRefusal } from "../../../convex/admin/playerMoves";
import type { NameRefusal } from "../../../convex/admin/teamNames";
import type { OeFileRefusal } from "../../../convex/feeds/settled";
import { HEADS, NOT_STARTING, plural, weekOfSeason } from "../../parts";
import { REGION } from "../../../shared/region";
import type { AlertKind } from "../../../convex/admin/alertKinds";
import type { NewsRefusal } from "../../../convex/world/news";
import type { StreamPlatform, StreamRefusal } from "../../../convex/world/streams";

/** The section's tabs, by id. */
export const TABS = ["Sim", "Alerts", "Report", "Lines", "TopUps", "Streams", "News", "Corrections", "StatsFile"] as const;
export type AdminTab = (typeof TABS)[number];

/** The word each tab shows. */
export const TAB_NAMES: Record<AdminTab, string> = {
  Sim: "Sim",
  Alerts: "Alerts",
  Report: "Report",
  Lines: "Cheer lines",
  TopUps: "Top-ups",
  Streams: "Streams",
  News: "News",
  Corrections: "Corrections",
  StatsFile: "Stats file",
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
    stagesToLoad: "Stage has no weeks",
    priceKept: "Price kept for played week",
    noNationality: "Player has no flag",
    testManagerRefused: "Test manager save refused",
    removedRejoined: "Removed manager rejoined",
    leagueCaseMissed: "Test league case never ran",
    unknownLivePlayer: "Live player not known",
    ruleBreakAllowed: "Rule break let through",
    noGoldFigures: "No gold in stats file",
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
  noNews: "No news yet: no card has a line, and nothing warns.",
  newsLine: "Line",
  /** What the line is: his card shows it under the head. */
  newsLineShape: "on his card, as Benched for the Wednesday series",
  newsFlag: "Flag",
  noFlag: "No flag",
  /** `Not starting: Wed 21 Jan 8:00am T1 v KT`. */
  notStartingFor: (series: string) => `${NOT_STARTING}: ${series}`,
  saveNews: "Save news",
  clearNews: "Clear",
  newsSaved: "News saved.",
  newsCleared: "News cleared.",
  newsRefused: (refusal: NewsRefusal): string => {
    switch (refusal.rule) {
      case "noLine":
        return "Write his line: his card shows it.";
      case "notInRegion":
        return `That team isn't one of the ${REGION.name}'s.`;
      case "notHisSeries":
        return "That series isn't one of his team's.";
      case "noSuchSeries":
        return "That series isn't on the schedule.";
    }
  },
} as const;

/** The Corrections and Stats file tabs' words. */
export const JOBS = {
  forfeit: "Forfeit",
  series: "Series",
  pickSeries: "Pick a series",
  noSeries: "No series to forfeit",
  moreSeries: "Later series show once earlier weeks are final.",
  winner: "Winner",
  pickWinner: "Pick the winner",
  score: "Score",
  pickScore: "Pick the score",
  /** `2-0`. */
  sweep: (wins: string) => `${wins}-0`,
  enterForfeit: "Enter forfeit",
  /** `Forfeit T1 v GEN?` */
  forfeitTitle: (series: string) => `Forfeit ${series}?`,
  /** `T1 win 2-0 with no games played, in the series due Thu 21 Jan 8:00am.` */
  forfeitLine: (winner: string, wins: string, due: string) => `${winner} win ${wins}-0 with no games played, in the series due ${due}. Only the two coaches score. You can't undo this.`,
  /** `T1 win 2-0 over GEN by forfeit.` */
  forfeited: (winner: string, loser: string, wins: string) => `${winner} win ${wins}-0 over ${loser} by forfeit.`,
  move: "Player move",
  player: "Player",
  pickPlayer: "Pick a player",
  newTeam: "New team",
  pickTeam: "Pick a team",
  movePlayer: "Move player",
  /** `Move Zeus to T1?` */
  moveTitle: (player: string, team: string) => `Move ${player} to ${team}?`,
  moveLine: (player: string, from: string, to: string, gameweek: number) =>
    `${player} goes from ${from} to ${to} from ${weekOfSeason(gameweek)}, at the same price. Managers who own ${player} keep the pick, even over the team cap, until their next transfers.`,
  /** `Zeus plays for T1 from Week 3.` */
  moved: (player: string, team: string, gameweek: number) => `${player} plays for ${team} from ${weekOfSeason(gameweek)}.`,
  teamName: "Team name",
  leagueName: "League name",
  name: "Name",
  find: "Find",
  noneFound: "None found. Try the start of a word in the name.",
  moreFound: "There are more. Type more of the name.",
  /** `joined Sat 3 Jan 7:45am` */
  joined: (when: string) => `joined ${when}`,
  /** `made by Faker Fan` */
  madeBy: (team: string) => `made by ${team}`,
  reset: "Reset",
  resetTitle: (name: string) => `Reset ${name}?`,
  resetLine: "It becomes a plain name, such as Team 48213. Its manager can change it in Settings.",
  wasReset: (name: string, standIn: string) => `${name} is now ${standIn}.`,
  newName: "New name",
  rename: "Rename",
  renameTitle: (name: string) => `Rename ${name}?`,
  renameLine: (name: string) => `Every member sees ${name} from now on.`,
  renamed: (name: string, stored: string) => `${name} is now ${stored}.`,
  file: "File",
  noFile: "None yet",
  driveFile: "Google Drive link or id",
  setFile: "Save file",
  /** `Save LEC 2027's stats file?` */
  setFileTitle: (season: string) => `Save ${season}'s stats file?`,
  setFileLine: (id: string, before: string | null) => `Final stats will come from ${id}${before === null ? "" : `, no longer from ${before}`}.`,
  fileSet: "File saved.",
} as const;

/** Why the server refused one of those jobs. */
export type JobRefusal = AdminRefusal | ForfeitRefusal | PlayerMoveRefusal | NameRefusal | OeFileRefusal;

/** A refused job in words. */
export function jobRefused(refusal: JobRefusal): string {
  switch (refusal.rule) {
    case "signedOut":
    case "noAdminsSet":
    case "notAdmin":
      return WORDS.refused(refusal);
    case "seriesIn":
      return `${refusal.winner} v ${refusal.loser} already has a result that day.`;
    case "weekFinal":
      return "Its week is final, so its points can't change.";
    case "noSuchPlayer":
      return `${refusal.handle} isn't on sale.`;
    case "noSuchTeam":
      return `${refusal.team} isn't one of the teams.`;
    case "sameTeam":
      return `Already with ${refusal.team}.`;
    case "seasonOver":
      return WORDS.noDeadlineLeft;
    case "pricesMoving":
      return `Prices are still moving for ${weekOfSeason(refusal.gameweek)}. Try again in a few minutes.`;
    case "teamGone":
      return "That team is gone.";
    case "leagueGone":
      return "That league is gone.";
    case "noName":
      return "Type a new name.";
    case "nameTooLong":
      return `League names are ${refusal.max} characters at most.`;
    case "notDriveFile":
      return "That isn't a Drive file. Paste its link or its id.";
  }
}

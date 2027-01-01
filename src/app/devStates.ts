// Every approved picture's state (docs/design/approved/<page>/), the dev URL that opens it and the
// picture it is checked against. /dev/states lists them; the UI checks read them from here.
import { LIVE_SERIES_ID } from "../fixtures/week3";
import { DEV_STATE_PARAM } from "../parts";
import { CARD_FROM_SEARCH, compareGo, helpGo, leagueGo, PATHS, pathTo, PRICES_RULE, profileGo, RULES_HASH, seriesGo, type Go } from "../paths";

/** The dev-only page listing every state. */
export const DEV_STATES_PATH = "/dev/states";

/** The landing page's states, opened at Home's address, where a visitor sees it (src/screens/landing/). */
export const LANDING_STATES = ["visitor", "visitor-break", "visitor-break-no-dates"] as const;

/** Whether a dev address asks for the landing page: with no server nobody is known signed out. */
export const opensLanding = (search: Record<string, unknown>) => LANDING_STATES.some((state) => state === search[DEV_STATE_PARAM]);

/** Whether a dev address asks for the playoffs pop-up over Home, in one of its states (src/screens/playoffs-popup/fixtures.ts). */
export const opensPlayoffs = (search: Record<string, unknown>) => String(search[DEV_STATE_PARAM]).startsWith("playoffs");

/** One approved state: its page's picture folder, its name there, where it opens in dev, and its picture. */
interface DevState {
  page: string;
  state: string;
  url: string;
  picture: string;
}

/** One state of a page: its name, its route, `?state=` when the route alone doesn't reach it, and a picture not named `1440-<state>.png`. */
interface StateAt {
  state: string;
  go: Go;
  /** Opened by `?state=<state>`. */
  param?: true;
  /** A query the route itself reads, such as the coach card's `from=points`. */
  query?: string;
  picture?: string;
}

/** A page's states, the first being its `1440.png`. */
const page = (name: string, states: StateAt[]): DevState[] =>
  states.map(({ state, go, param, query, picture }, i) => {
    const search = [query, param && `${DEV_STATE_PARAM}=${state}`].filter(Boolean).join("&");
    return {
      page: name,
      state,
      url: pathTo({ ...go, hash: undefined } as Go) + (search ? `?${search}` : "") + (go.hash ? `#${go.hash}` : ""),
      picture: `docs/design/approved/${name}/${picture ?? (i === 0 ? "1440.png" : `1440-${state}.png`)}`,
    };
  });

const home: Go = { to: PATHS.home };
const finalWeek: Go = { to: PATHS.pointsWeek, params: { week: "2" } };
const faker: Go = { to: PATHS.playerCard, params: { playerId: "faker" } };
const kkoma: Go = { to: PATHS.coachCard, params: { coachId: "kkoma" } };
/** A card's pictures opened from Pick Team, with its keys. */
const FROM_PICK_TEAM = `${CARD_FROM_SEARCH}=pickTeam`;
const minji = profileGo("minji");

/**
 * Every state, named as its picture is: the HTML file, or its `?v=` or `#`. Not here: the crests
 * (no screen), and Settings' sign-up steps, drawn over Pick team (signed out), which has no route yet.
 */
export const DEV_STATES: readonly DevState[] = [
  ...page("home", [
    { state: "live", go: home },
    { state: "idle", go: home, param: true },
    { state: "buff", go: home, param: true },
    { state: "buff-live", go: home, param: true },
  ]),
  // Over Home, as over any page.
  ...page("playoffs-popup", [{ state: "playoffs", go: home, param: true }]),
  ...page("landing", [
    { state: "visitor", go: home, param: true },
    { state: "visitor-break", go: home, param: true, picture: "1440-over.png" },
    { state: "visitor-break-no-dates", go: home, param: true, picture: "1440-over-no-dates.png" },
  ]),
  ...page("pick-team", [
    { state: "pick", go: { to: PATHS.pickTeam }, picture: "1440-rift.png" },
    { state: "slots", go: { to: PATHS.pickTeam }, param: true, picture: "1440-list.png" },
    { state: "swap", go: { to: PATHS.pickTeam }, param: true, picture: "1440-rift-swap.png" },
  ]),
  ...page("front-door", [
    { state: "front", go: { to: PATHS.createTeam }, picture: "1440-first.png" },
    { state: "part", go: { to: PATHS.createTeam }, param: true, picture: "1440-rows.png" },
    { state: "joining", go: { to: PATHS.createTeam }, param: true },
    { state: "part-ahead", go: { to: PATHS.createTeam }, param: true, picture: "1440-ahead.png" },
  ]),
  ...page("transfers", [
    { state: "transfers", go: { to: PATHS.transfers }, picture: "1440-rows.png" },
    { state: "sold", go: { to: PATHS.transfers }, param: true, picture: "1440-sold.png" },
    { state: "bought", go: { to: PATHS.transfers }, param: true, picture: "1440.png" },
    { state: "confirm", go: { to: PATHS.transfers }, param: true, picture: "1440-confirm.png" },
    { state: "confirm-three", go: { to: PATHS.transfers }, param: true },
    { state: "confirm-five", go: { to: PATHS.transfers }, param: true },
    { state: "two-buffs", go: { to: PATHS.transfers }, param: true },
    { state: "confirmed", go: { to: PATHS.transfers }, param: true, picture: "1440-confirmed.png" },
    { state: "ask-remake", go: { to: PATHS.transfers }, param: true },
    { state: "remake", go: { to: PATHS.transfers }, param: true },
    { state: "ask-limitless", go: { to: PATHS.transfers }, param: true },
    { state: "limitless", go: { to: PATHS.transfers }, param: true },
    { state: "limitless-confirm", go: { to: PATHS.transfers }, param: true },
    { state: "ahead", go: { to: PATHS.transfers }, param: true, picture: "1440-ahead-full.png" },
    { state: "ahead-sold", go: { to: PATHS.transfers }, param: true, picture: "1440-ahead.png" },
  ]),
  ...page("between-splits", [
    { state: "break", go: { to: PATHS.pickTeam }, param: true },
    { state: "break-no-dates", go: { to: PATHS.pickTeam }, param: true, picture: "1440-no-dates.png" },
    // The LEC's picture draws Transfers.
    { state: "break-transfers", go: { to: PATHS.transfers }, param: true, picture: "1440-lec.png" },
  ]),
  // Home's, in the same folder.
  ...page("between-splits", [
    { state: "home", go: home, query: `${DEV_STATE_PARAM}=break`, picture: "home-1440.png" },
    { state: "home-no-dates", go: home, query: `${DEV_STATE_PARAM}=break-no-dates`, picture: "home-1440-no-dates.png" },
    { state: "front-door", go: { to: PATHS.createTeam }, query: `${DEV_STATE_PARAM}=break`, picture: "front-door-1440.png" },
    { state: "front-door-no-dates", go: { to: PATHS.createTeam }, query: `${DEV_STATE_PARAM}=break-no-dates`, picture: "front-door-1440-no-dates.png" },
  ]),
  // Each on Week 2, a final one, as their pictures are; a week in play is the latest.
  ...page("points", [
    { state: "points", go: finalWeek },
    { state: "rift-live", go: { to: PATHS.points } },
    { state: "sub", go: finalWeek, param: true, picture: "1440-rift-sub.png" },
    { state: "double", go: finalWeek, param: true, picture: "1440-rift-double.png" },
    { state: "three", go: finalWeek, param: true, picture: "1440-rift-three.png" },
    { state: "hit", go: finalWeek, param: true, picture: "1440-rift-hit.png" },
  ]),
  ...page("leagues", [
    { state: "league", go: leagueGo("pub-league") },
    { state: "overall", go: leagueGo("overall") },
    { state: "legend", go: leagueGo("overall"), param: true, picture: "1440-overall.png" },
    { state: "admin", go: leagueGo("pub-league"), param: true },
    { state: "create", go: leagueGo("pub-league"), param: true },
    { state: "created", go: leagueGo("pub-league"), param: true },
    { state: "join", go: leagueGo("pub-league"), param: true },
    { state: "member", go: leagueGo("flol-discord") },
    { state: "delete", go: leagueGo("pub-league"), param: true },
    { state: "leave", go: leagueGo("flol-discord"), param: true },
    { state: "before", go: leagueGo("overall"), param: true, picture: "1440-overall-before.png" },
    { state: "join-bad", go: leagueGo("pub-league"), param: true },
    { state: "remove-pick", go: leagueGo("pub-league"), param: true },
    { state: "remove", go: leagueGo("pub-league"), param: true },
    { state: "rename", go: leagueGo("pub-league"), param: true },
    { state: "cap", go: leagueGo("pub-league"), param: true },
    { state: "none", go: leagueGo("overall"), param: true },
    { state: "soon", go: leagueGo("off-9r3d"), param: true, picture: "1440-early.png" },
    { state: "loading", go: leagueGo("pub-league"), param: true },
    { state: "error", go: leagueGo("pub-league"), param: true },
    { state: "unranked", go: leagueGo("overall"), param: true },
  ]),
  ...page("stats", [
    { state: "stats", go: { to: PATHS.stats } },
    { state: "pergame", go: { to: PATHS.stats }, param: true },
    { state: "coaches", go: { to: PATHS.stats }, param: true },
    { state: "captains", go: { to: PATHS.stats }, param: true },
  ]),
  ...page("live", [
    { state: "live", go: { to: PATHS.live } },
    { state: "idle", go: { to: PATHS.live }, param: true },
    { state: "down", go: { to: PATHS.live }, param: true },
  ]),
  ...page("series", [
    { state: "series", go: seriesGo(LIVE_SERIES_ID), param: true },
    { state: "events", go: seriesGo(LIVE_SERIES_ID), param: true },
    { state: "f21", go: seriesGo("w3-sat-1"), picture: "1440-three.png" },
    { state: "live", go: seriesGo(LIVE_SERIES_ID) },
    { state: "next", go: seriesGo("w4-wed-1") },
  ]),
  ...page("compare", [
    { state: "compare", go: compareGo("faker") },
    { state: "pick", go: compareGo("faker"), param: true },
    { state: "coaches", go: compareGo("kkoma") },
  ]),
  ...page("price-changes", [{ state: "week-4", go: { to: PATHS.priceChanges } }]),
  ...page("settings", [
    { state: "settings", go: { to: PATHS.settings }, param: true },
    { state: "display", go: { to: PATHS.settings }, param: true },
    { state: "emails", go: { to: PATHS.settings }, param: true },
    { state: "emails-on", go: { to: PATHS.settings }, param: true, picture: "1440-emails.png" },
    { state: "account", go: { to: PATHS.settings }, param: true },
    { state: "delete", go: { to: PATHS.settings }, param: true },
  ]),
  ...page("lck-hub", [
    { state: "hub", go: { to: PATHS.hub } },
    { state: "results", go: { to: PATHS.hub }, param: true },
    { state: "standings", go: { to: PATHS.hub }, param: true },
    { state: "teams", go: { to: PATHS.hub }, param: true },
  ]),
  ...page("player-card", [
    { state: "card", go: faker, query: FROM_PICK_TEAM },
    { state: "week", go: faker, param: true },
    { state: "fixtures", go: faker, param: true, query: FROM_PICK_TEAM },
    { state: "champs", go: faker, param: true, query: FROM_PICK_TEAM },
  ]),
  ...page("coach-card", [
    { state: "coach", go: kkoma, query: FROM_PICK_TEAM },
    { state: "week", go: kkoma, query: `${CARD_FROM_SEARCH}=points` },
    { state: "roster", go: kkoma, param: true, query: FROM_PICK_TEAM },
  ]),
  ...page("profile", [
    { state: "points", go: minji },
    { state: "history", go: minji, param: true },
    { state: "transfers", go: minji, param: true },
  ]),
  ...page("help", [
    { state: "help", go: helpGo() },
    { state: "help-step4", go: helpGo("points-scored") },
    { state: "rules", go: helpGo(RULES_HASH) },
    { state: "rules-open", go: helpGo(PRICES_RULE) },
  ]),
  ...page("following", [
    { state: "following", go: { to: PATHS.following } },
    { state: "truck", go: { to: PATHS.following }, param: true },
    { state: "none", go: { to: PATHS.following }, param: true },
    { state: "waiting", go: { to: PATHS.following }, param: true },
  ]),
];

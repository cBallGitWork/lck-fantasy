/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as admin_access from "../admin/access.js";
import type * as admin_alerts from "../admin/alerts.js";
import type * as admin_clock from "../admin/clock.js";
import type * as admin_forfeits from "../admin/forfeits.js";
import type * as admin_pageErrors from "../admin/pageErrors.js";
import type * as admin_playerMoves from "../admin/playerMoves.js";
import type * as admin_seasonCheck from "../admin/seasonCheck.js";
import type * as admin_seasonReport from "../admin/seasonReport.js";
import type * as admin_sim from "../admin/sim.js";
import type * as admin_teamNames from "../admin/teamNames.js";
import type * as admin_testManagerDeadline from "../admin/testManagerDeadline.js";
import type * as admin_testManagerRoll from "../admin/testManagerRoll.js";
import type * as admin_testManagerStore from "../admin/testManagerStore.js";
import type * as admin_testManagers from "../admin/testManagers.js";
import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as feeds_leaguepedia from "../feeds/leaguepedia.js";
import type * as feeds_live from "../feeds/live.js";
import type * as feeds_liveTables from "../feeds/liveTables.js";
import type * as feeds_liveWindow from "../feeds/liveWindow.js";
import type * as feeds_load from "../feeds/load.js";
import type * as feeds_oraclesElixir from "../feeds/oraclesElixir.js";
import type * as feeds_replay from "../feeds/replay.js";
import type * as feeds_schedule from "../feeds/schedule.js";
import type * as feeds_schedulePage from "../feeds/schedulePage.js";
import type * as feeds_settled from "../feeds/settled.js";
import type * as following_cheers from "../following/cheers.js";
import type * as following_feed from "../following/feed.js";
import type * as following_fit from "../following/fit.js";
import type * as following_follows from "../following/follows.js";
import type * as following_lines from "../following/lines.js";
import type * as gameweeks_entryGameweeks from "../gameweeks/entryGameweeks.js";
import type * as gameweeks_pointsStore from "../gameweeks/pointsStore.js";
import type * as gameweeks_starAndFlop from "../gameweeks/starAndFlop.js";
import type * as http from "../http.js";
import type * as leagues_membership from "../leagues/membership.js";
import type * as leagues_page from "../leagues/page.js";
import type * as leagues_standings from "../leagues/standings.js";
import type * as leagues_store from "../leagues/store.js";
import type * as leagues_tables from "../leagues/tables.js";
import type * as leagues_tierPicksStore from "../leagues/tierPicksStore.js";
import type * as outbound_email from "../outbound/email.js";
import type * as outbound_liveFeed from "../outbound/liveFeed.js";
import type * as outbound_schedulePage from "../outbound/schedulePage.js";
import type * as outbound_settledStats from "../outbound/settledStats.js";
import type * as scoring_game from "../scoring/game.js";
import type * as scoring_series from "../scoring/series.js";
import type * as signIn_autoFill from "../signIn/autoFill.js";
import type * as signIn_frontDoor from "../signIn/frontDoor.js";
import type * as signIn_invites from "../signIn/invites.js";
import type * as signIn_providers from "../signIn/providers.js";
import type * as signIn_signUp from "../signIn/signUp.js";
import type * as signIn_store from "../signIn/store.js";
import type * as squads_autoSubs from "../squads/autoSubs.js";
import type * as squads_budget from "../squads/budget.js";
import type * as squads_buffs from "../squads/buffs.js";
import type * as squads_carry from "../squads/carry.js";
import type * as squads_priceMoveStore from "../squads/priceMoveStore.js";
import type * as squads_splitBreak from "../squads/splitBreak.js";
import type * as squads_splitBreakStore from "../squads/splitBreakStore.js";
import type * as squads_squad from "../squads/squad.js";
import type * as squads_transfers from "../squads/transfers.js";
import type * as squads_weekStore from "../squads/weekStore.js";
import type * as stats_gameStats from "../stats/gameStats.js";
import type * as stats_live from "../stats/live.js";
import type * as world_season from "../world/season.js";
import type * as world_series from "../world/series.js";
import type * as world_seasonSettings from "../world/seasonSettings.js";
import type * as world_simSeason from "../world/simSeason.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  "admin/access": typeof admin_access;
  "admin/alerts": typeof admin_alerts;
  "admin/clock": typeof admin_clock;
  "admin/forfeits": typeof admin_forfeits;
  "admin/pageErrors": typeof admin_pageErrors;
  "admin/playerMoves": typeof admin_playerMoves;
  "admin/seasonCheck": typeof admin_seasonCheck;
  "admin/seasonReport": typeof admin_seasonReport;
  "admin/sim": typeof admin_sim;
  "admin/teamNames": typeof admin_teamNames;
  "admin/testManagerDeadline": typeof admin_testManagerDeadline;
  "admin/testManagerRoll": typeof admin_testManagerRoll;
  "admin/testManagerStore": typeof admin_testManagerStore;
  "admin/testManagers": typeof admin_testManagers;
  auth: typeof auth;
  crons: typeof crons;
  "feeds/leaguepedia": typeof feeds_leaguepedia;
  "feeds/live": typeof feeds_live;
  "feeds/liveTables": typeof feeds_liveTables;
  "feeds/liveWindow": typeof feeds_liveWindow;
  "feeds/load": typeof feeds_load;
  "feeds/oraclesElixir": typeof feeds_oraclesElixir;
  "feeds/replay": typeof feeds_replay;
  "feeds/schedule": typeof feeds_schedule;
  "feeds/schedulePage": typeof feeds_schedulePage;
  "feeds/settled": typeof feeds_settled;
  "following/cheers": typeof following_cheers;
  "following/feed": typeof following_feed;
  "following/fit": typeof following_fit;
  "following/follows": typeof following_follows;
  "following/lines": typeof following_lines;
  "gameweeks/entryGameweeks": typeof gameweeks_entryGameweeks;
  "gameweeks/pointsStore": typeof gameweeks_pointsStore;
  "gameweeks/starAndFlop": typeof gameweeks_starAndFlop;
  http: typeof http;
  "leagues/membership": typeof leagues_membership;
  "leagues/page": typeof leagues_page;
  "leagues/standings": typeof leagues_standings;
  "leagues/store": typeof leagues_store;
  "leagues/tables": typeof leagues_tables;
  "leagues/tierPicksStore": typeof leagues_tierPicksStore;
  "outbound/email": typeof outbound_email;
  "outbound/liveFeed": typeof outbound_liveFeed;
  "outbound/schedulePage": typeof outbound_schedulePage;
  "outbound/settledStats": typeof outbound_settledStats;
  "scoring/game": typeof scoring_game;
  "scoring/series": typeof scoring_series;
  "signIn/autoFill": typeof signIn_autoFill;
  "signIn/frontDoor": typeof signIn_frontDoor;
  "signIn/invites": typeof signIn_invites;
  "signIn/providers": typeof signIn_providers;
  "signIn/signUp": typeof signIn_signUp;
  "signIn/store": typeof signIn_store;
  "squads/autoSubs": typeof squads_autoSubs;
  "squads/budget": typeof squads_budget;
  "squads/buffs": typeof squads_buffs;
  "squads/carry": typeof squads_carry;
  "squads/priceMoveStore": typeof squads_priceMoveStore;
  "squads/splitBreak": typeof squads_splitBreak;
  "squads/splitBreakStore": typeof squads_splitBreakStore;
  "squads/squad": typeof squads_squad;
  "squads/transfers": typeof squads_transfers;
  "squads/weekStore": typeof squads_weekStore;
  "stats/gameStats": typeof stats_gameStats;
  "stats/live": typeof stats_live;
  "world/season": typeof world_season;
  "world/series": typeof world_series;
  "world/seasonSettings": typeof world_seasonSettings;
  "world/simSeason": typeof world_simSeason;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

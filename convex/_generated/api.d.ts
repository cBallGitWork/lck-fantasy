/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin_access from "../admin/access.js";
import type * as admin_alertKinds from "../admin/alertKinds.js";
import type * as admin_alertTables from "../admin/alertTables.js";
import type * as admin_alerts from "../admin/alerts.js";
import type * as admin_backtestScorer from "../admin/backtestScorer.js";
import type * as admin_clock from "../admin/clock.js";
import type * as admin_forfeits from "../admin/forfeits.js";
import type * as admin_pageErrors from "../admin/pageErrors.js";
import type * as admin_playerMoves from "../admin/playerMoves.js";
import type * as admin_priceSpread from "../admin/priceSpread.js";
import type * as admin_seasonCheck from "../admin/seasonCheck.js";
import type * as admin_seasonReport from "../admin/seasonReport.js";
import type * as admin_sim from "../admin/sim.js";
import type * as admin_simLoad from "../admin/simLoad.js";
import type * as admin_simTrouble from "../admin/simTrouble.js";
import type * as admin_simTroubleTables from "../admin/simTroubleTables.js";
import type * as admin_spark from "../admin/spark.js";
import type * as admin_teamNames from "../admin/teamNames.js";
import type * as admin_testManagerDeadline from "../admin/testManagerDeadline.js";
import type * as admin_testManagerLeagueStore from "../admin/testManagerLeagueStore.js";
import type * as admin_testManagerLeagues from "../admin/testManagerLeagues.js";
import type * as admin_testManagerRoll from "../admin/testManagerRoll.js";
import type * as admin_testManagerStore from "../admin/testManagerStore.js";
import type * as admin_testManagerTables from "../admin/testManagerTables.js";
import type * as admin_testManagers from "../admin/testManagers.js";
import type * as admin_topUps from "../admin/topUps.js";
import type * as admin_wipe from "../admin/wipe.js";
import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as feeds_gameTables from "../feeds/gameTables.js";
import type * as feeds_leaguepedia from "../feeds/leaguepedia.js";
import type * as feeds_live from "../feeds/live.js";
import type * as feeds_liveTables from "../feeds/liveTables.js";
import type * as feeds_liveWindow from "../feeds/liveWindow.js";
import type * as feeds_load from "../feeds/load.js";
import type * as feeds_movePages from "../feeds/movePages.js";
import type * as feeds_moveRows from "../feeds/moveRows.js";
import type * as feeds_oraclesElixir from "../feeds/oraclesElixir.js";
import type * as feeds_replay from "../feeds/replay.js";
import type * as feeds_schedule from "../feeds/schedule.js";
import type * as feeds_schedulePage from "../feeds/schedulePage.js";
import type * as feeds_settled from "../feeds/settled.js";
import type * as feeds_storedRows from "../feeds/storedRows.js";
import type * as following_cheerStore from "../following/cheerStore.js";
import type * as following_cheerTables from "../following/cheerTables.js";
import type * as following_cheers from "../following/cheers.js";
import type * as following_feed from "../following/feed.js";
import type * as following_fit from "../following/fit.js";
import type * as following_followTables from "../following/followTables.js";
import type * as following_follows from "../following/follows.js";
import type * as following_lineStore from "../following/lineStore.js";
import type * as following_lines from "../following/lines.js";
import type * as following_page from "../following/page.js";
import type * as following_receiver from "../following/receiver.js";
import type * as following_weekMoves from "../following/weekMoves.js";
import type * as following_weeks from "../following/weeks.js";
import type * as gameweeks_allManagers from "../gameweeks/allManagers.js";
import type * as gameweeks_betweenSplits from "../gameweeks/betweenSplits.js";
import type * as gameweeks_deadlineTables from "../gameweeks/deadlineTables.js";
import type * as gameweeks_entryGameweeks from "../gameweeks/entryGameweeks.js";
import type * as gameweeks_finishWeek from "../gameweeks/finishWeek.js";
import type * as gameweeks_gameweek from "../gameweeks/gameweek.js";
import type * as gameweeks_homeFacts from "../gameweeks/homeFacts.js";
import type * as gameweeks_listedSeries from "../gameweeks/listedSeries.js";
import type * as gameweeks_liveWeek from "../gameweeks/liveWeek.js";
import type * as gameweeks_myPoints from "../gameweeks/myPoints.js";
import type * as gameweeks_perfectScore from "../gameweeks/perfectScore.js";
import type * as gameweeks_pointsStore from "../gameweeks/pointsStore.js";
import type * as gameweeks_seasonSchedule from "../gameweeks/seasonSchedule.js";
import type * as gameweeks_seriesLine from "../gameweeks/seriesLine.js";
import type * as gameweeks_seriesPage from "../gameweeks/seriesPage.js";
import type * as gameweeks_stagesToLoadAlert from "../gameweeks/stagesToLoadAlert.js";
import type * as gameweeks_starAndFlop from "../gameweeks/starAndFlop.js";
import type * as gameweeks_topScorers from "../gameweeks/topScorers.js";
import type * as gameweeks_weekAverage from "../gameweeks/weekAverage.js";
import type * as gameweeks_weekFigures from "../gameweeks/weekFigures.js";
import type * as gameweeks_weekPoints from "../gameweeks/weekPoints.js";
import type * as gameweeks_weekStats from "../gameweeks/weekStats.js";
import type * as gameweeks_weekStatsTable from "../gameweeks/weekStatsTable.js";
import type * as gameweeks_yourWeek from "../gameweeks/yourWeek.js";
import type * as helpers from "../helpers.js";
import type * as http from "../http.js";
import type * as leagues_acting from "../leagues/acting.js";
import type * as leagues_groupsTable from "../leagues/groupsTable.js";
import type * as leagues_leagueTables from "../leagues/leagueTables.js";
import type * as leagues_membership from "../leagues/membership.js";
import type * as leagues_overallGroups from "../leagues/overallGroups.js";
import type * as leagues_page from "../leagues/page.js";
import type * as leagues_privateLeagues from "../leagues/privateLeagues.js";
import type * as leagues_rows from "../leagues/rows.js";
import type * as leagues_seasonFinishes from "../leagues/seasonFinishes.js";
import type * as leagues_standings from "../leagues/standings.js";
import type * as leagues_store from "../leagues/store.js";
import type * as leagues_tablePage from "../leagues/tablePage.js";
import type * as leagues_tableStore from "../leagues/tableStore.js";
import type * as leagues_tables from "../leagues/tables.js";
import type * as leagues_tabs from "../leagues/tabs.js";
import type * as leagues_tierPicks from "../leagues/tierPicks.js";
import type * as leagues_tierPicksStore from "../leagues/tierPicksStore.js";
import type * as leagues_tiers from "../leagues/tiers.js";
import type * as leagues_wrongCodes from "../leagues/wrongCodes.js";
import type * as outbound_email from "../outbound/email.js";
import type * as outbound_fetchOk from "../outbound/fetchOk.js";
import type * as outbound_healthchecks from "../outbound/healthchecks.js";
import type * as outbound_liveFeed from "../outbound/liveFeed.js";
import type * as outbound_schedulePage from "../outbound/schedulePage.js";
import type * as outbound_settledStats from "../outbound/settledStats.js";
import type * as profile_page from "../profile/page.js";
import type * as profile_regions from "../profile/regions.js";
import type * as refusal from "../refusal.js";
import type * as scoring_game from "../scoring/game.js";
import type * as scoring_series from "../scoring/series.js";
import type * as settings_deleting from "../settings/deleting.js";
import type * as settings_page from "../settings/page.js";
import type * as signIn_autoFill from "../signIn/autoFill.js";
import type * as signIn_frontDoor from "../signIn/frontDoor.js";
import type * as signIn_invites from "../signIn/invites.js";
import type * as signIn_managerTables from "../signIn/managerTables.js";
import type * as signIn_providers from "../signIn/providers.js";
import type * as signIn_signUp from "../signIn/signUp.js";
import type * as signIn_store from "../signIn/store.js";
import type * as signIn_writeLimits from "../signIn/writeLimits.js";
import type * as squads_autoSubs from "../squads/autoSubs.js";
import type * as squads_budget from "../squads/budget.js";
import type * as squads_buffs from "../squads/buffs.js";
import type * as squads_capFixStore from "../squads/capFixStore.js";
import type * as squads_carry from "../squads/carry.js";
import type * as squads_priceChanges from "../squads/priceChanges.js";
import type * as squads_priceDemand from "../squads/priceDemand.js";
import type * as squads_priceMoveStore from "../squads/priceMoveStore.js";
import type * as squads_prices from "../squads/prices.js";
import type * as squads_splitBreak from "../squads/splitBreak.js";
import type * as squads_splitBreakStore from "../squads/splitBreakStore.js";
import type * as squads_squad from "../squads/squad.js";
import type * as squads_squadAfterTransfers from "../squads/squadAfterTransfers.js";
import type * as squads_storedWeek from "../squads/storedWeek.js";
import type * as squads_swapGains from "../squads/swapGains.js";
import type * as squads_transfers from "../squads/transfers.js";
import type * as squads_weekStore from "../squads/weekStore.js";
import type * as stats_gameStats from "../stats/gameStats.js";
import type * as stats_live from "../stats/live.js";
import type * as stats_storedSeries from "../stats/storedSeries.js";
import type * as world_gameweekSettings from "../world/gameweekSettings.js";
import type * as world_news from "../world/news.js";
import type * as world_newsTables from "../world/newsTables.js";
import type * as world_rosterPrices from "../world/rosterPrices.js";
import type * as world_season from "../world/season.js";
import type * as world_seasonSettings from "../world/seasonSettings.js";
import type * as world_series from "../world/series.js";
import type * as world_simPrices from "../world/simPrices.js";
import type * as world_simSeason from "../world/simSeason.js";
import type * as world_streamTables from "../world/streamTables.js";
import type * as world_streams from "../world/streams.js";
import type * as world_teams from "../world/teams.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "admin/access": typeof admin_access;
  "admin/alertKinds": typeof admin_alertKinds;
  "admin/alertTables": typeof admin_alertTables;
  "admin/alerts": typeof admin_alerts;
  "admin/backtestScorer": typeof admin_backtestScorer;
  "admin/clock": typeof admin_clock;
  "admin/forfeits": typeof admin_forfeits;
  "admin/pageErrors": typeof admin_pageErrors;
  "admin/playerMoves": typeof admin_playerMoves;
  "admin/priceSpread": typeof admin_priceSpread;
  "admin/seasonCheck": typeof admin_seasonCheck;
  "admin/seasonReport": typeof admin_seasonReport;
  "admin/sim": typeof admin_sim;
  "admin/simLoad": typeof admin_simLoad;
  "admin/simTrouble": typeof admin_simTrouble;
  "admin/simTroubleTables": typeof admin_simTroubleTables;
  "admin/spark": typeof admin_spark;
  "admin/teamNames": typeof admin_teamNames;
  "admin/testManagerDeadline": typeof admin_testManagerDeadline;
  "admin/testManagerLeagueStore": typeof admin_testManagerLeagueStore;
  "admin/testManagerLeagues": typeof admin_testManagerLeagues;
  "admin/testManagerRoll": typeof admin_testManagerRoll;
  "admin/testManagerStore": typeof admin_testManagerStore;
  "admin/testManagerTables": typeof admin_testManagerTables;
  "admin/testManagers": typeof admin_testManagers;
  "admin/topUps": typeof admin_topUps;
  "admin/wipe": typeof admin_wipe;
  auth: typeof auth;
  crons: typeof crons;
  "feeds/gameTables": typeof feeds_gameTables;
  "feeds/leaguepedia": typeof feeds_leaguepedia;
  "feeds/live": typeof feeds_live;
  "feeds/liveTables": typeof feeds_liveTables;
  "feeds/liveWindow": typeof feeds_liveWindow;
  "feeds/load": typeof feeds_load;
  "feeds/movePages": typeof feeds_movePages;
  "feeds/moveRows": typeof feeds_moveRows;
  "feeds/oraclesElixir": typeof feeds_oraclesElixir;
  "feeds/replay": typeof feeds_replay;
  "feeds/schedule": typeof feeds_schedule;
  "feeds/schedulePage": typeof feeds_schedulePage;
  "feeds/settled": typeof feeds_settled;
  "feeds/storedRows": typeof feeds_storedRows;
  "following/cheerStore": typeof following_cheerStore;
  "following/cheerTables": typeof following_cheerTables;
  "following/cheers": typeof following_cheers;
  "following/feed": typeof following_feed;
  "following/fit": typeof following_fit;
  "following/followTables": typeof following_followTables;
  "following/follows": typeof following_follows;
  "following/lineStore": typeof following_lineStore;
  "following/lines": typeof following_lines;
  "following/page": typeof following_page;
  "following/receiver": typeof following_receiver;
  "following/weekMoves": typeof following_weekMoves;
  "following/weeks": typeof following_weeks;
  "gameweeks/allManagers": typeof gameweeks_allManagers;
  "gameweeks/betweenSplits": typeof gameweeks_betweenSplits;
  "gameweeks/deadlineTables": typeof gameweeks_deadlineTables;
  "gameweeks/entryGameweeks": typeof gameweeks_entryGameweeks;
  "gameweeks/finishWeek": typeof gameweeks_finishWeek;
  "gameweeks/gameweek": typeof gameweeks_gameweek;
  "gameweeks/homeFacts": typeof gameweeks_homeFacts;
  "gameweeks/listedSeries": typeof gameweeks_listedSeries;
  "gameweeks/liveWeek": typeof gameweeks_liveWeek;
  "gameweeks/myPoints": typeof gameweeks_myPoints;
  "gameweeks/perfectScore": typeof gameweeks_perfectScore;
  "gameweeks/pointsStore": typeof gameweeks_pointsStore;
  "gameweeks/seasonSchedule": typeof gameweeks_seasonSchedule;
  "gameweeks/seriesLine": typeof gameweeks_seriesLine;
  "gameweeks/seriesPage": typeof gameweeks_seriesPage;
  "gameweeks/stagesToLoadAlert": typeof gameweeks_stagesToLoadAlert;
  "gameweeks/starAndFlop": typeof gameweeks_starAndFlop;
  "gameweeks/topScorers": typeof gameweeks_topScorers;
  "gameweeks/weekAverage": typeof gameweeks_weekAverage;
  "gameweeks/weekFigures": typeof gameweeks_weekFigures;
  "gameweeks/weekPoints": typeof gameweeks_weekPoints;
  "gameweeks/weekStats": typeof gameweeks_weekStats;
  "gameweeks/weekStatsTable": typeof gameweeks_weekStatsTable;
  "gameweeks/yourWeek": typeof gameweeks_yourWeek;
  helpers: typeof helpers;
  http: typeof http;
  "leagues/acting": typeof leagues_acting;
  "leagues/groupsTable": typeof leagues_groupsTable;
  "leagues/leagueTables": typeof leagues_leagueTables;
  "leagues/membership": typeof leagues_membership;
  "leagues/overallGroups": typeof leagues_overallGroups;
  "leagues/page": typeof leagues_page;
  "leagues/privateLeagues": typeof leagues_privateLeagues;
  "leagues/rows": typeof leagues_rows;
  "leagues/seasonFinishes": typeof leagues_seasonFinishes;
  "leagues/standings": typeof leagues_standings;
  "leagues/store": typeof leagues_store;
  "leagues/tablePage": typeof leagues_tablePage;
  "leagues/tableStore": typeof leagues_tableStore;
  "leagues/tables": typeof leagues_tables;
  "leagues/tabs": typeof leagues_tabs;
  "leagues/tierPicks": typeof leagues_tierPicks;
  "leagues/tierPicksStore": typeof leagues_tierPicksStore;
  "leagues/tiers": typeof leagues_tiers;
  "leagues/wrongCodes": typeof leagues_wrongCodes;
  "outbound/email": typeof outbound_email;
  "outbound/fetchOk": typeof outbound_fetchOk;
  "outbound/healthchecks": typeof outbound_healthchecks;
  "outbound/liveFeed": typeof outbound_liveFeed;
  "outbound/schedulePage": typeof outbound_schedulePage;
  "outbound/settledStats": typeof outbound_settledStats;
  "profile/page": typeof profile_page;
  "profile/regions": typeof profile_regions;
  refusal: typeof refusal;
  "scoring/game": typeof scoring_game;
  "scoring/series": typeof scoring_series;
  "settings/deleting": typeof settings_deleting;
  "settings/page": typeof settings_page;
  "signIn/autoFill": typeof signIn_autoFill;
  "signIn/frontDoor": typeof signIn_frontDoor;
  "signIn/invites": typeof signIn_invites;
  "signIn/managerTables": typeof signIn_managerTables;
  "signIn/providers": typeof signIn_providers;
  "signIn/signUp": typeof signIn_signUp;
  "signIn/store": typeof signIn_store;
  "signIn/writeLimits": typeof signIn_writeLimits;
  "squads/autoSubs": typeof squads_autoSubs;
  "squads/budget": typeof squads_budget;
  "squads/buffs": typeof squads_buffs;
  "squads/capFixStore": typeof squads_capFixStore;
  "squads/carry": typeof squads_carry;
  "squads/priceChanges": typeof squads_priceChanges;
  "squads/priceDemand": typeof squads_priceDemand;
  "squads/priceMoveStore": typeof squads_priceMoveStore;
  "squads/prices": typeof squads_prices;
  "squads/splitBreak": typeof squads_splitBreak;
  "squads/splitBreakStore": typeof squads_splitBreakStore;
  "squads/squad": typeof squads_squad;
  "squads/squadAfterTransfers": typeof squads_squadAfterTransfers;
  "squads/storedWeek": typeof squads_storedWeek;
  "squads/swapGains": typeof squads_swapGains;
  "squads/transfers": typeof squads_transfers;
  "squads/weekStore": typeof squads_weekStore;
  "stats/gameStats": typeof stats_gameStats;
  "stats/live": typeof stats_live;
  "stats/storedSeries": typeof stats_storedSeries;
  "world/gameweekSettings": typeof world_gameweekSettings;
  "world/news": typeof world_news;
  "world/newsTables": typeof world_newsTables;
  "world/rosterPrices": typeof world_rosterPrices;
  "world/season": typeof world_season;
  "world/seasonSettings": typeof world_seasonSettings;
  "world/series": typeof world_series;
  "world/simPrices": typeof world_simPrices;
  "world/simSeason": typeof world_simSeason;
  "world/streamTables": typeof world_streamTables;
  "world/streams": typeof world_streams;
  "world/teams": typeof world_teams;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};

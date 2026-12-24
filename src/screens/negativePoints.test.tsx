// @vitest-environment node
// Points below zero carry the minus sign, never a hyphen, on every page that writes them (src/parts/text/figures.ts, pointsOf).
import { expect, test } from "vitest";
import { DEFAULT_STREAM, STREAMS } from "../fixtures/streams";
import { MINUS } from "../parts";
import { compareGo } from "../paths";
import { noop, plain, html } from "../testing/render";
import { CoachCard } from "./coach-card/CoachCard";
import { FROM_POINTS } from "./coach-card/fixtures";
import { COMPARE_PLAYERS, FAKER, SEARCH_ROWS } from "./compare/fixtures";
import { CompareHead } from "./compare/Head";
import { HeadToHead } from "./compare/HeadToHead";
import { PickSecond } from "./compare/PickSecond";
import { FOLLOWING } from "./following/fixtures";
import { FollowingView } from "./following/FollowingView";
import { Home } from "./home";
import { HOME_IDLE, HOME_LIVE } from "./home/fixtures";
import { LIVE_NOW } from "./live/fixtures";
import { LiveNow } from "./live/Live";
import { PERFECT_WEEK3 } from "./perfect-game/fixtures";
import { PerfectGame } from "./perfect-game/PerfectGame";
import { PICK_TEAM_DATA, PICK_TEAM_STATES } from "./pick-team/fixtures";
import { PickTeamView } from "./pick-team/PickTeam";
import { CARD_FROM_POINTS } from "./player-card/fixtures";
import { PlayerCard } from "./player-card/PlayerCard";
import { POINTS_FIXTURE } from "./points/fixtures";
import { PointsPage } from "./points/PointsPage";
import { Profile } from "./profile";
import { PROFILE } from "./profile/fixtures";
import { SERIES_VIEWS } from "./series/fixtures";
import { SeriesFinal } from "./series/SeriesPage";
import { SEASON_PLAYERS, SPANS } from "./stats/fixtures";
import { START_VIEW } from "./stats/stats";
import { StatsPage } from "./stats/StatsPage";
import { TRANSFERS_PICTURE } from "./transfers/fixtures";
import { TRANSFER_VIEWS, TransfersPage } from "./transfers/TransfersPage";

/** Every figure the pages' data holds points under. */
const POINT_KEYS = new Set(["points", "total", "before", "weekPoints", "pointsSoFar", "you", "yours"]);

/** What is never below zero: the points to a tier, and how many times a season's line was earned. */
const NEVER_BELOW_ZERO = new Set(["tierGaps", "lines"]);

/** The page's data with every one of its points below zero. */
function belowZero<T>(data: T): T {
  if (Array.isArray(data)) return data.map(belowZero) as T;
  if (data === null || typeof data !== "object") return data;
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, POINT_KEYS.has(key) && typeof value === "number" ? -7 : NEVER_BELOW_ZERO.has(key) ? value : belowZero(value)])) as T;
}

/** Pick Team's players, each season and last series below zero: its data names points by those. */
const pickPlayersBelowZero = Object.fromEntries(Object.entries(PICK_TEAM_DATA.players).map(([id, p]) => [id, { ...p, stats: p.stats && { ...p.stats, season: -7, last3: p.stats.last3.map((one) => ({ ...one, points: -7 })) } }]));

const picker = { streams: STREAMS, picked: DEFAULT_STREAM, onPick: noop };
const following = { onCheer: noop, onAccept: noop, onDecline: noop, onUnfollow: noop, onRemove: noop, onBlock: noop };

test.each([
  ["Points, a player's card open", <PointsPage data={belowZero(POINTS_FIXTURE)} view="Rift view" open="Faker" />],
  ["Points in Card view", <PointsPage data={belowZero(POINTS_FIXTURE)} view="Card view" />],
  ["Perfect game", <PerfectGame game={belowZero(PERFECT_WEEK3)} view="Rift view" selected="flex" onSelect={noop} />],
  ["Perfect game in Card view", <PerfectGame game={belowZero(PERFECT_WEEK3)} view="Card view" />],
  ["Home, a series live", <Home data={belowZero(HOME_LIVE)} />],
  ["Home, nothing live", <Home data={belowZero(HOME_IDLE)} />],
  ["Live", <LiveNow {...belowZero(LIVE_NOW)} picker={picker} />],
  ["a profile's Points", <Profile data={belowZero(PROFILE)} account={null} />],
  ["a profile's History", <Profile data={belowZero(PROFILE)} account={null} initialTab="History" />],
  ["Series", <SeriesFinal series={belowZero(SERIES_VIEWS.final.series)} account={null} />],
  ["Following", <FollowingView data={belowZero(FOLLOWING)} {...following} />],
  ["the coach card's This week", <CoachCard data={belowZero(FROM_POINTS)} from="points" tab="This week" onTab={noop} />],
  ["the coach card's History", <CoachCard data={belowZero(FROM_POINTS)} from="points" tab="History" onTab={noop} />],
  ["the coach card's Roster", <CoachCard data={belowZero(FROM_POINTS)} from="points" tab="Roster" onTab={noop} />],
  ["the player card's This week", <PlayerCard card={belowZero(CARD_FROM_POINTS)} compare={compareGo("faker")} initialTab="This week" />],
  ["the player card's History", <PlayerCard card={belowZero(CARD_FROM_POINTS)} compare={compareGo("faker")} initialTab="History" />],
  ["Compare's head", <CompareHead left={belowZero(FAKER)} right={belowZero(COMPARE_PLAYERS.Chovy!)} />],
  ["Compare", <HeadToHead left={belowZero(FAKER)} right={belowZero(COMPARE_PLAYERS.Chovy!)} />],
  ["Compare's search", <PickSecond first={FAKER} rows={belowZero(SEARCH_ROWS)} canPick={() => true} onPick={noop} />],
  ["Stats", <StatsPage account={null} view={START_VIEW} rows={belowZero(SEASON_PLAYERS)} spans={SPANS} onChange={noop} />],
  ["Pick Team, a player's card open", <PickTeamView data={{ ...PICK_TEAM_DATA, players: pickPlayersBelowZero }} state={PICK_TEAM_STATES.pick} dispatch={noop} />],
  ["Transfers", <TransfersPage {...TRANSFERS_PICTURE} squad={belowZero(TRANSFERS_PICTURE.squad)} players={belowZero(TRANSFERS_PICTURE.players)} />],
  ["Transfers' List view", <TransfersPage {...TRANSFERS_PICTURE} squad={belowZero(TRANSFERS_PICTURE.squad)} view={TRANSFER_VIEWS[1]} />],
])("points below zero read −7, never -7, on %s", (_, page) => {
  const out = plain(html(page));
  expect(out.match(/.{0,20}-\d.{0,10}/g) ?? []).toEqual([]);
  expect(out).toContain(`${MINUS}7`);
});

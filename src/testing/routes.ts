import { PATHS, type Go, type ScreenKey } from "../paths";

// Each route, with its params, and the screen folder it renders. A screen's own content is
// tested in its folder, so building a screen never touches this file.
export const ROUTES: Record<ScreenKey, [Go, string]> = {
  home: [{ to: PATHS.home }, "home"],
  pickTeam: [{ to: PATHS.pickTeam }, "pick-team"],
  createTeam: [{ to: PATHS.createTeam }, "pick-team-signed-out"],
  invite: [{ to: PATHS.invite, params: { code: "AAAA-4TQ1" } }, "pick-team-signed-out"],
  transfers: [{ to: PATHS.transfers }, "transfers"],
  points: [{ to: PATHS.points }, "points"],
  pointsWeek: [{ to: PATHS.pointsWeek, params: { week: "2" } }, "points"],
  leagues: [{ to: PATHS.leagues }, "leagues"],
  league: [{ to: PATHS.league, params: { leagueId: "pub-league" } }, "leagues"],
  leagueJoin: [{ to: PATHS.leagueJoin, params: { code: "GANK-4TQ1" } }, "leagues"],
  stats: [{ to: PATHS.stats }, "stats"],
  live: [{ to: PATHS.live }, "live"],
  series: [{ to: PATHS.series, params: { seriesId: "w3-sat-2" } }, "series"],
  compare: [{ to: PATHS.compare, params: { playerId: "faker" } }, "compare"],
  perfectGame: [{ to: PATHS.perfectGame }, "perfect-game"],
  perfectGameWeek: [{ to: PATHS.perfectGameWeek, params: { week: "2" } }, "perfect-game"],
  priceChanges: [{ to: PATHS.priceChanges }, "price-changes"],
  priceChangesWeek: [{ to: PATHS.priceChangesWeek, params: { week: "3" } }, "price-changes"],
  settings: [{ to: PATHS.settings }, "settings"],
  hub: [{ to: PATHS.hub }, "lck-hub"],
  playerCard: [{ to: PATHS.playerCard, params: { playerId: "faker" } }, "player-card"],
  coachCard: [{ to: PATHS.coachCard, params: { coachId: "kkoma" } }, "coach-card"],
  profile: [{ to: PATHS.profile, params: { managerId: "minji" } }, "profile"],
  following: [{ to: PATHS.following }, "following"],
  privacy: [{ to: PATHS.privacy }, "legal"],
  terms: [{ to: PATHS.terms }, "legal"],
  help: [{ to: PATHS.help }, "help"],
  admin: [{ to: PATHS.admin }, "admin"],
};

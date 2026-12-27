import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { alerts } from "./admin/alertTables";
import { TEST_MANAGER_STYLES } from "./admin/testManagers";
import { gamePages, games, rawRow } from "./feeds/gameTables";
import { liveFrames, scheduledSeries } from "./feeds/liveTables";
import { cheerLines, cheers } from "./following/cheerTables";
import { SCORE_BANDS } from "./following/fit";
import { blocks, follows } from "./following/followTables";
import { deadlineTiers, priceMoves, tierName } from "./gameweeks/deadlineTables";
import { seriesPoints, weekStats } from "./gameweeks/weekStatsTable";
import { overallGroups } from "./leagues/groupsTable";
import { literals } from "./helpers";
import { wrongCodes } from "./leagues/wrongCodes";
import { writeKind } from "./signIn/writeLimits";
import { BUFF_EFFECTS } from "./squads/buffs";
import { placedWeekArg, PLAYER_ROLES, STARTER_SLOTS } from "./squads/squad";
import { gameweekSettings, ranUnder, seasonSettings, split, splitPriceLine, stage, tierDivision } from "./world/seasonSettings";

// Tables arrive with the features that need them (docs/data-model.md holds the model).

const playerRole = literals(PLAYER_ROLES);

/** A final series as a gameweek's stored points count it. */
export const countedSeries = v.object({ series: v.id("series"), version: v.number() });

/** Where a manager's score sits among a gameweek's (convex/following/fit.ts, `bandCuts`). */
export const scoreBandValue = literals(SCORE_BANDS);

/** A gameweek's state (docs/data-model.md, Gameweeks). */
export const gameweekState = literals(["toCome", "live", "final"]);

/** A competition: its name, region, time zone (never shown: every time on screen is the manager's own,
 *  Craig, 19 Nov 2026) and the sign its money is written with (`₩`). */
export const competitionFields = { name: v.string(), region: v.string(), timeZone: v.string(), currency: v.string() };

/** A price's pick, by team code: a player by role and handle, or the team's coach, which is the team
 *  and has no handle (spec/01). */
export const pricedPick = {
  team: v.string(),
  role: v.union(playerRole, v.literal("coach")),
  handle: v.optional(v.string()),
};

/** A price row's marks (spec/02): an academy player, his floor the academy price; who stored it, unset for the season file's. */
const priceRowFlags = { academy: v.optional(v.boolean()), setBy: v.optional(v.union(v.literal("move"), v.literal("admin"))) };

/** The most points a manager has in a gameweek, and whose; null before anyone has scored. */
export const highest = v.union(v.object({ entry: v.id("entries"), points: v.number() }), v.null());
/** A pick by `pickKey`, how many managers have him counting, and that with each one's multiplier, a Captain 1.5. */
export const pickHeld = { key: v.string(), counting: v.number(), weight: v.number() };

/** A tier's row on Overall's panel (`TierPicksRow`): its top Captain as a price row names him, and its
 *  top buff with its effect for the icon; null where nobody in the tier picked one. Shares in whole per cent. */
export const tierPicksRow = v.object({
  tier: tierName,
  managers: v.number(),
  captain: v.union(v.object({ ...pricedPick, share: v.number() }), v.null()),
  buff: v.union(v.object({ name: v.string(), effect: literals(BUFF_EFFECTS), share: v.number() }), v.null()),
});

/** Where an entry finished its season: its rank and tier on the whole Overall table (`seasonFinishes`). */
export const seasonFinish = { entry: v.id("entries"), manager: v.id("managers"), rank: v.number(), tier: v.object({ tier: tierName, division: tierDivision }) };

/** One of an entry's nine in a gameweek. */
const pickRow = {
  entry: v.id("entries"),
  gameweek: v.number(),
  slot: v.union(literals(STARTER_SLOTS), v.literal("bench")),
  /** On the bench: 1 is bench 1. */
  benchOrder: v.optional(v.number()),
  ...pricedPick,
  /** The Captain; there is no vice-captain (spec/04). */
  captain: v.boolean(),
  /** In won: the price it was bought at. */
  buyPrice: v.number(),
};

export default defineSchema({
  ...authTables, // Convex Auth's accounts and sessions (convex/auth.ts); a manager's `account` is its `users` id.
  // The real world (convex/world): filled by feeds, corrected by an admin, never written by the game.
  competitions: defineTable(competitionFields).index("by_name", ["name"]),
  seasons: defineTable({
    competition: v.id("competitions"),
    year: v.number(),
    splits: v.array(split),
    settings: seasonSettings,
    /** Unset for a season with no stages yet, such as 2027's until its dates are out. */
    stages: v.optional(v.array(stage)),
    /** Made-up values, held until the real ones are known (spec/10). */
    madeUp: v.boolean(),
    /** Each split's price line, from its first prices; unset where prices were set by hand. */
    priceLines: v.optional(v.array(splitPriceLine)),
    /** Oracle's Elixir's file's Google Drive id, set by an admin (convex/feeds/settled.ts), and when it was last fetched. */
    oeFileId: v.optional(v.string()), settledFetchedAt: v.optional(v.number()),
  }).index("by_competition", ["competition", "year"]),
  gameweeks: defineTable({
    season: v.id("seasons"),
    number: v.number(),
    split: v.number(),
    /** In ms since the epoch, UTC. */
    deadline: v.number(),
    state: gameweekState,
    /** Its stage's name, one of its season's `stages`; unset in a season with none. */
    stage: v.optional(v.string()),
    /** Its settings as rows before #888 held them, until `moveSettingsOut` moves them to `gameweekSettings`. */
    ranUnder: v.optional(ranUnder),
    /** Every entry's points for it have been stored at least once: from then league tables count it (spec/08, Tables; #758). */
    pointsIn: v.optional(v.boolean()),
    /** The final series its stored points count, each at the `version` they counted (convex/gameweeks/finishWeek.ts). */
    counted: v.optional(v.array(countedSeries)),
    /** An admin topped every manager's free transfers up to the cap for it (spec/03, Top-ups); unset is no. */
    toppedUp: v.optional(v.boolean()),
  }).index("by_season", ["season", "number"]),
  gameweekSettings,
  /** A pick's price in won from a gameweek on, until its next row (docs/data-model.md, `prices`). */
  prices: defineTable({ season: v.id("seasons"), fromGameweek: v.number(), ...pricedPick, won: v.number(), ...priceRowFlags }).index("by_season", ["season", "fromGameweek"]),
  teams: defineTable({ name: v.string(), oeId: v.string() }).index("by_oeId", ["oeId"]),
  /** Known by Oracle's Elixir's id; picks name him by `handle`, his first name, and screens show `name`, his latest, once renamed (Craig, 8 Dec 2026, #685). `nationality` is his country, for his flag; unset until known (spec/16, Flags). */
  players: defineTable({ handle: v.string(), oeId: v.string(), name: v.optional(v.string()), nationality: v.optional(v.string()) }).index("by_oeId", ["oeId"]).index("by_handle", ["handle"]),
  series: defineTable({
    /** Game 1: Oracle's Elixir has no series id, so a series is known by its opening game. */
    firstGame: v.optional(v.id("games")),
    /** A forfeit's scheduled start, as an admin entered it: it has no game 1 (#661). */
    forfeitAt: v.optional(v.number()),
    /** Game 1's start, or a forfeit's scheduled one; missing on a row stored before #758, which no gameweek counts until it is loaded again. */
    startedAt: v.optional(v.number()),
    teams: v.array(v.id("teams")),
    /** Games won by each team, in `teams` order. */
    score: v.array(v.number()),
    /** When the last game ended, in ms since the epoch. */
    endedAt: v.number(),
    /** Every game's settled stats are in (spec/11, Final); else `waiting` says which and why. */
    settledStatsIn: v.boolean(),
    waiting: v.array(v.string()),
    /** How many times its games were stored or corrected, so a week counts it again; unset for none. */
    version: v.optional(v.number()),
  }).index("by_firstGame", ["firstGame"]).index("by_forfeitAt", ["forfeitAt"]).index("by_startedAt", ["startedAt"]).index("by_endedAt", ["endedAt"]),
  games,
  gamePages,
  gameLineups: defineTable({
    game: v.id("games"),
    player: v.id("players"),
    team: v.id("teams"),
    role: playerRole,
    champion: v.string(),
  }).index("by_game", ["game"]),

  // Stats (convex/stats): each player's, as the feeds sent them.
  gameStats: defineTable({
    game: v.id("games"),
    player: v.id("players"),
    participantId: v.number(),
    kills: v.number(),
    deaths: v.number(),
    assists: v.number(),
    goldLeadAt: v.union(v.number(), v.null()),
    firstBlood: v.boolean(),
    biggestMultikill: v.number(),
    /** Leaguepedia's, unset until its match data is in. */
    soloKills: v.optional(v.number()),
    steals: v.optional(v.number()),
    raw: rawRow,
  })
    .index("by_game", ["game"])
    .index("by_player", ["player"]),
  // Live (convex/feeds/liveTables.ts): games in play and the series to read.
  liveFrames,
  scheduledSeries,

  // The game (convex/signIn makes a manager, its entry and its picks on sign-up).
  managers: defineTable({
    /** The signed-in account: Google or Discord, through Convex Auth (spec/09). */
    account: v.string(),
    /** The account's, set once, in every region (spec/16, One account, two regions). */
    country: v.string(),
    /** When the manager ticked the Terms and Privacy, and which version (spec/09). */
    agreed: v.object({ at: v.number(), version: v.string() }),
    /** A test manager's made-up name; unset for a real manager, whose own name is never kept (Craig, 24 Dec 2026). */
    name: v.optional(v.string()),
    /** A test manager's style (spec/10, The road to launch); unset for a real manager. Nothing a
     *  manager reads says test manager (#400). */
    testStyle: v.optional(literals(TEST_MANAGER_STYLES)),
  }).index("by_account", ["account"]),
  /** Each account's writes in its limits' last window (convex/signIn/writeLimits.ts, #617). */
  accountWrites: defineTable({ account: v.string(), kind: writeKind, at: v.number() }).index("by_account", ["account", "kind", "at"]),
  /** A personal invite to the closed tests, one person each (spec/10, The road to launch). */
  invites: defineTable({
    code: v.string(),
    /** Who Craig made it for, as he wrote it. */
    for: v.string(),
    /** The account that signed up with it, and when; unset while unused. */
    used: v.optional(v.object({ account: v.string(), at: v.number() })),
  })
    .index("by_code", ["code"])
    .index("by_account", ["used.account"]),
  entries: defineTable({
    manager: v.id("managers"),
    season: v.id("seasons"),
    teamName: v.string(),
    banner: v.optional(v.string()), // The hangul banner (spec/13): optional, moderated like the team name.
    /** One of its season's teams: each region's entry has its own (spec/16). */
    favouriteTeam: v.id("teams"),
    /** The first gameweek it scores; it starts on 0 points (spec/09, Joining late). */
    firstGameweek: v.number(),
    /** In won: the budget less what the squad cost. Null for a season with no budget. */
    bank: v.union(v.number(), v.null()),
  })
    .index("by_manager", ["manager", "season"])
    .index("by_season", ["season"]),
  /** An entry's squad for one gameweek (docs/data-model.md, `picks`). */
  picks: defineTable(pickRow).index("by_entry", ["entry", "gameweek"]),
  /** An entry's squad for its Limitless week alone, as `picks` holds the saved one, which stays there untouched and
   *  is back at the next deadline (spec/06, Limitless; convex/squads/storedWeek.ts). */
  limitlessPicks: defineTable(pickRow).index("by_entry", ["entry", "gameweek"]),
  /** One player out and one in, of a confirm an entry made before a gameweek's deadline
   *  (docs/data-model.md, `transfers`; spec/03). A confirm is undone whole, the latest first. Its
   *  hits are worked out from the gameweek's rows, never stored (convex/squads/storedWeek.ts, `transfersAt`). */
  transfers: defineTable({
    entry: v.id("entries"),
    gameweek: v.number(),
    /** The gameweek's confirms in order: 1 is its first. */
    confirm: v.number(),
    out: v.object(pricedPick),
    in: v.object(pricedPick),
    /** In won: what the pick out sold for and the pick in cost. */
    outPrice: v.number(),
    inPrice: v.number(),
    /** In won: the price the pick out was bought at, his again if he is bought back or the confirm undone. */
    outBuyPrice: v.number(),
    /** The week just before the confirm, on each of its rows, which its Undo puts back; missing on rows before #686. */
    weekBefore: v.optional(placedWeekArg),
    /** Made in the Limitless week's squad: no money moved, and it counts for no hit, bank or tie-break (spec/06). */
    limitless: v.optional(v.literal(true)),
  }).index("by_entry", ["entry", "gameweek", "confirm"]),
  /** An entry's points for a gameweek as last scored (docs/data-model.md, `entryGameweeks`; #622): its
   *  total after hits, the points its hits took off, and whether its gameweek was live or final then.
   *  Written a page of entries at a time by convex/gameweeks/entryGameweeks.ts; a re-score overwrites. */
  entryGameweeks: defineTable({
    season: v.id("seasons"),
    entry: v.id("entries"),
    gameweek: v.number(),
    points: v.number(),
    hitPoints: v.number(),
    state: literals(["live", "final"]),
    /** The tie chain's steps for the week (spec/08, Tables; #38): regular transfers, the Captains'
     *  points and the team's value at its deadline, in won. Unset on a row stored before them; storing again fills them. */
    transfers: v.optional(v.number()),
    captainPoints: v.optional(v.number()),
    teamValue: v.optional(v.number()),
    /** Places gained (+) or lost on Overall's season table that week, and where the score sits among everyone's, kept as
     *  the gameweek turns final (convex/following/weekMoves.ts); unset until then, and on one stored before they were kept. */
    rankMove: v.optional(v.number()),
    band: v.optional(scoreBandValue),
    /** The place on Overall's season table after the week, and among the week's own points: a profile's History. Kept with the move. */
    rank: v.optional(v.number()),
    weekRank: v.optional(v.number()),
  })
    .index("by_entry", ["entry", "gameweek"])
    .index("by_gameweek", ["season", "gameweek", "entry"]),
  /** A buff an entry played in a gameweek (docs/data-model.md, `buffPlays`): its name, one of its
   *  season's `settings.buffs`. */
  buffPlays: defineTable({ entry: v.id("entries"), gameweek: v.number(), buff: v.string() }).index("by_entry", ["entry", "gameweek"]),

  // Leagues (convex/leagues): each belongs to one season, so to one region. Overall, country and team
  // leagues exist once each per season (spec/08; spec/16).
  leagues: defineTable(
    v.union(
      v.object({ season: v.id("seasons"), kind: v.literal("overall") }),
      v.object({ season: v.id("seasons"), kind: v.literal("country"), country: v.string() }),
      v.object({ season: v.id("seasons"), kind: v.literal("team"), team: v.id("teams") }),
      v.object({
        season: v.id("seasons"),
        kind: v.literal("private"),
        name: v.string(),
        code: v.string(),
        maker: v.id("entries"),
        /** The gameweek its scoring starts from, picked by its maker. */
        startGameweek: v.number(),
      }),
    ),
  )
    .index("by_kind", ["season", "kind"])
    .index("by_country", ["season", "country"])
    .index("by_team", ["season", "team"])
    .index("by_code", ["code"]),
  leagueEntries: defineTable({ league: v.id("leagues"), entry: v.id("entries") }).index("by_league", ["league", "entry"]).index("by_entry", ["entry"]),
  /** Managers a private league's maker removed: they can't rejoin it (spec/08). */
  leagueRemovals: defineTable({ league: v.id("leagues"), entry: v.id("entries") }).index("by_league", ["league", "entry"]),
  wrongCodes, // convex/leagues/wrongCodes.ts
  /** A gameweek's figures over every manager whose team scores in it, for the pages to read in one row
   *  (convex/gameweeks/weekFigures.ts): counted at its deadline, and again each time its points are stored.
   *  The Average, the average Captain, the Highest and the Perfect score are null before anyone has scored;
   *  a row stored before the Perfect score was kept has none until its points are stored again. */
  weekFigures: defineTable({
    season: v.id("seasons"),
    gameweek: v.number(),
    managers: v.number(),
    average: v.union(v.number(), v.null()),
    captain: v.union(v.number(), v.null()),
    highest,
    perfect: v.optional(v.union(v.number(), v.null())),
    picks: v.array(v.object({ ...pickHeld, points: v.number() })),
  }).index("by_gameweek", ["season", "gameweek"]),
  weekStats, // convex/gameweeks/weekStatsTable.ts
  seriesPoints, // convex/gameweeks/weekStatsTable.ts
  deadlineTiers, // convex/gameweeks/deadlineTables.ts
  /** Overall's Captains and buffs by tier for a gameweek, counted once at its deadline (spec/08; convex/leagues/tierPicks.ts). */
  tierPicks: defineTable({ season: v.id("seasons"), gameweek: v.number(), rows: v.array(tierPicksRow) }).index("by_gameweek", ["season", "gameweek"]),
  priceMoves, // convex/gameweeks/deadlineTables.ts
  /** An entry's final rank and tier on the whole Overall season table, kept as its season's last gameweek
   *  turns final (spec/08, Overall tiers; convex/leagues/seasonFinishes.ts): a profile's Past seasons. */
  seasonFinishes: defineTable({ season: v.id("seasons"), ...seasonFinish })
    .index("by_entry", ["entry"])
    .index("by_manager", ["manager"]),
  overallGroups, // convex/leagues/groupsTable.ts
  follows, // convex/following/followTables.ts
  blocks, // convex/following/followTables.ts
  cheers, // convex/following/cheerTables.ts
  cheerLines, // convex/following/cheerTables.ts

  // The sim (convex/admin/clock.ts): its one stored moment, which Next day and Play to end move (spec/10);
  // and each gameweek its test managers have made their week for, once (convex/admin/testManagerDeadline.ts).
  // `playing` is when a press's jobs last moved on, in real time, and unset once they are done.
  simClock: defineTable({ now: v.number(), playing: v.optional(v.number()) }),
  testManagerWeeks: defineTable({ season: v.id("seasons"), gameweek: v.number() }).index("by_gameweek", ["season", "gameweek"]),

  alerts, // convex/admin/alertTables.ts
});

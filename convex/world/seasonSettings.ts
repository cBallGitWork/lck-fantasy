// A season's settings and its stages' (docs/data-model.md): every value Craig may tune, as data.
import { defineTable } from "convex/server";
import { v } from "convex/values";
import { TIER_NAMES } from "../leagues/tiers";
import { BUFF_EFFECTS } from "../squads/buffs";
import { PLAYER_ROLES, STARTER_SLOTS } from "../squads/squad";
import { literals } from "../helpers";
import { writeLimit } from "../signIn/writeLimits";

export const tierName = literals(TIER_NAMES);
/** A tier's division, I to IV; Master, Grandmaster and Challenger have none (convex/leagues/tiers.ts, `Division`). */
export const tierDivision = v.union(v.literal(1), v.literal(2), v.literal(3), v.literal(4), v.null());

/** A number for each of `keys`: slot sizes, role minimums. */
const countPer = <K extends string>(keys: readonly K[]) =>
  v.object(Object.fromEntries(keys.map((key) => [key, v.number()])) as Record<K, ReturnType<typeof v.number>>);

const on = { on: v.boolean() };
const flatLine = v.object({ ...on, points: v.number() });
const perLine = v.object({ ...on, per: v.number(), max: v.number() });
const rolePerLine = v.object({ ...on, per: countPer(PLAYER_ROLES), max: v.number() });

/** convex/scoring/game.ts's PlayerTable: a multikill's points keyed by its size, "4" a quadra. */
const playerTable = v.object({
  kills: rolePerLine,
  assists: perLine,
  deaths: rolePerLine,
  goldLeadAt: v.object({ ...on, points: v.number(), atMinutes: v.number() }),
  soloKill: flatLine,
  firstBlood: flatLine,
  deathless: flatLine,
  multikill: v.object({ ...on, points: v.record(v.string(), v.number()) }),
  steal: flatLine,
});

/** convex/scoring/game.ts's CoachTable. */
const coachTable = v.object({
  firstTower: flatLine,
  mostDrakes: flatLine,
  mostBarons: flatLine,
  mostElders: flatLine,
  quickWin: v.object({ ...on, points: v.number(), underMinutes: v.number() }),
});

/** A season's rules, every value Craig may tune (spec/01, 02, 03, 04, 06, 09): data, never code. */
export const seasonSettings = v.object({
  /** convex/squads/squad.ts's SquadSettings. */
  squad: v.object({
    starterSlots: countPer(STARTER_SLOTS),
    benchSize: v.number(),
    minPerRole: countPer(PLAYER_ROLES),
    teamCap: v.union(v.number(), v.null()),
  }),
  /** In won; null for no budget (spec/10). */
  budget: v.union(v.number(), v.null()),
  /** In won: Auto-fill aims to spend at least the budget less this (spec/09). */
  autoFillGap: v.number(),
  /** convex/squads/transfers.ts's TransferSettings. */
  transfers: v.object({
    freePerGameweek: v.number(),
    bankCap: v.number(),
    hitPoints: v.number(),
    freeAfterUnlimited: v.number(),
    reopenDays: v.number(),
    /** Missing, as on a season stored before it, is none; loading data/lck sets it. */
    loadingMinutes: v.optional(v.number()),
  }),
  carryMultiplier: v.number(),
  /** How many minutes before its week's first series a gameweek's deadline falls; a moved first series
   *  takes its week's deadline with it (spec/10, Gameweeks). Missing, as on a season stored before it, a
   *  moved series leaves its deadline put; loading data/<region> sets it. */
  deadlineMinutesBefore: v.optional(v.number()),
  /** Each buff, its multiplier where its effect has one, and how many a manager gets per split (spec/06). */
  buffs: v.array(v.object({ name: v.string(), effect: literals(BUFF_EFFECTS), multiplier: v.optional(v.number()), perSplit: v.number() })),
  teamNameMaxLength: v.number(),
  /** convex/leagues/membership.ts's LeagueSettings (spec/08, Private leagues). Required, as `live` is. */
  privateLeagueCap: v.number(),
  privateLeagueSize: v.union(v.number(), v.null()),
  /** The longest private league name, in characters as a reader counts them (shared/names.ts), on create
   *  and rename (spec/08, Private leagues). Missing, as on a season stored before it, is no limit; loading
   *  data/<region> sets it. */
  leagueNameMax: v.optional(v.number()),
  /** How many managers one can follow, requests waiting included (spec/14, Following). Required,
   *  as `live` is. */
  followCap: v.number(),
  /** False while it runs as a closed test: only an account with a personal invite signs up (spec/10,
   *  The road to launch). Missing, as on a season stored before it, is open. */
  signUpOpen: v.optional(v.boolean()),
  /** Whether Overall splits into Legend and Rise in the season's second split: the LCK's does, the
   *  LEC's doesn't (spec/08; spec/16). Missing, as on a season stored before it, splits. */
  overallSplits: v.optional(v.boolean()),
  /** convex/leagues/tables.ts's FirstPageCut: a league table's rows a page, and on a long table's
   *  first page the top rows and the rows either side of the manager's (spec/08, The Leagues page).
   *  The page reads it from data/<region>; missing, as on a season stored before it, the server has
   *  no use for it. */
  leagueTablePage: v.optional(v.object({ pageSize: v.number(), top: v.number(), around: v.number() })),
  /** convex/gameweeks/yourWeek.ts's YourWeekSettings: how many Stars and Killers Points' Your week lists
   *  (spec/12, Points). The page reads it from data/<region>; missing, as leagueTablePage's is. */
  yourWeek: v.optional(v.object({ picks: v.number() })),
  /** A Captain on this many or more in one series, after the multiplier, is a big Captain on the feed (spec/14,
   *  The feed). The page reads it from data/<region>; missing, as leagueTablePage's is. */
  bigCaptainPoints: v.optional(v.number()),
  /** The cheer lines' numbers (spec/14, Lines): the points a Captain blanks on and a dear player flops on, or fewer, and
   *  the share of managers whose score is high, and low. Missing, as on a season stored before it, no line fits; loading
   *  data/<region> sets it. */
  cheerLines: v.optional(v.object({ blankPoints: v.number(), flopPoints: v.number(), bandShare: v.number() })),
  /** convex/leagues/tiers.ts's TierCutoff lines, best first: Overall's tier cut-offs (spec/08,
   *  Overall tiers). Required, as `live` is. */
  tierCutoffs: v.array(
    v.object({
      tier: tierName,
      division: tierDivision,
      topPercent: v.number(),
      atLeast: v.optional(v.number()),
    }),
  ),
  /** Live points (spec/11, Live): how often each live game's feed is read, and how long with no new
   *  reading counts as down. Required, unlike `signUpOpen`: no deployment has stored a season yet,
   *  and loading data/lck rewrites settings. */
  live: v.object({
    pollSeconds: v.number(),
    downAfterSeconds: v.number(),
    /** The league's page on lolesports.com (`lck` reads lolesports.com/en-US/leagues/lck), whose
     *  schedule gives each game's feed id. */
    leagueSlug: v.string(),
    /** How long after a series' scheduled start a game that never started stops being read, unless
     *  the page says the series is over first; no alert either way (Craig, 2 Dec 2026). */
    stopAfterHours: v.number(),
    /** The sim's only: how long a replayed game takes, about a minute (spec/10, The road to launch). */
    replaySeconds: v.optional(v.number()),
  }),
  /** Settled stats (spec/11, Final): how many hours apart Oracle's Elixir's file and Leaguepedia's
   *  pages are fetched for a season in play (Craig, 2 Dec 2026, #618), and how many after a series ends
   *  it turns final (#758). Required, as `live` is, but for `finalAfterHours`: missing on a season stored
   *  before it, whose series never turn final until its file is loaded again. */
  settled: v.object({ fetchEveryHours: v.number(), finalAfterHours: v.optional(v.number()) }),
  /** convex/signIn/writeLimits.ts's WriteLimits: how often one account may write, each kind a count
   *  over a number of hours (#617; Craig, 8 Dec 2026). Required, as `live` is. */
  writeLimits: v.object({ saves: writeLimit, transfers: writeLimit, leagues: writeLimit, newTeams: writeLimit }),
  /** How many codes that join nothing one account may try in so many hours before Join pauses for
   *  it until the window is up (spec/08, Private leagues; Craig, 9 Dec 2026). Missing, as on a season
   *  stored before it, never pauses; loading data/lck sets it. */
  wrongCodeLimit: v.optional(writeLimit),
  /** The scoring table (spec/05): convex/scoring/game.ts's PlayerTable and CoachTable, and
   *  convex/scoring/series.ts's SeriesRules. Required, as `live` is. */
  scoring: v.object({
    player: playerTable,
    coach: coachTable,
    series: v.object({ bestGames: v.number(), coachSeriesWin: v.number(), coachSeriesLoss: v.number() }),
  }),
  /** convex/squads/prices.ts's PriceSettings: the formula and the weekly moves (spec/02). Required,
   *  as `live` is. */
  prices: v.object({
    seasonWeights: v.array(v.number()),
    minSeries: v.number(),
    lowPercentile: v.number(),
    teamWeight: v.number(),
    bend: v.number(),
    floor: v.number(),
    top: v.number(),
    coachTop: v.number(),
    rounding: v.number(),
    gap: v.optional(v.object({ low: v.number(), high: v.number() })),
    spacing: v.number(),
    academy: v.number(),
    formWeeks: v.number(),
    formGap: v.number(),
    step: v.number(),
    transferShare: v.number(),
    /** Missing, as on a season stored before it (the sim started 24 Dec 2026), every move is `step`. */
    biggerMoves: v.optional(v.array(v.object({ step: v.number(), formGap: v.number(), transferShare: v.number() }))),
    lowOwnership: v.number(),
  }),
});

/** A split; `closedTest` marks one played as a closed test, such as the LCK Cup, whose teams are wiped
 *  before launch, so it never makes Legend and Rise (spec/10, The road to launch). */
export const split = v.object({ number: v.number(), name: v.string(), closedTest: v.optional(v.boolean()) });

/** A split's price line from its first prices (convex/squads/prices.ts's PriceLine) and each team's
 *  strength by code: weekly form is priced on both (spec/02, Price moves). */
export const splitPriceLine = v.object({
  split: v.number(),
  line: v.object({
    ownLow: v.number(),
    ownHigh: v.number(),
    teamLow: v.number(),
    teamHigh: v.number(),
    coachLow: v.number(),
    coachHigh: v.number(),
    topBlend: v.number(),
  }),
  teamShares: v.array(v.object({ team: v.string(), share: v.number() })),
});

/** A stage and its settings, which stand in for the season's in its gameweeks (spec/10, Stages and
 *  their settings): the cap on one team's players, the budget in won (null for none), and whether
 *  transfers are unlimited, with no hits. `teams` is who plays in it, by code, best seed first, added once they are
 *  known (spec/10, Knockouts): unset until then, and on a season stored before it. Checked by stageTeams.ts. */
export const stage = v.object({
  name: v.string(),
  split: v.number(),
  teamCap: v.union(v.number(), v.null()),
  budget: v.union(v.number(), v.null()),
  unlimitedTransfers: v.boolean(),
  teams: v.optional(v.array(v.string())),
});

/** The raised stage a split has reached (convex/gameweeks/raisedStage.ts), and its first gameweek. */
export const raisedStage = v.object({ split: v.number(), stage: v.string(), gameweek: v.number() });

/** The settings and stages a gameweek runs under: its season's until its deadline, then those it kept (spec/10). */
export const ranUnder = v.object({ settings: seasonSettings, stages: v.optional(v.array(stage)) });

/** Each gameweek's `ranUnder`, apart from its row, so the many reads of a gameweek row, such as the
 *  minute deadline job's, stay small (#888): read through gameweekSettings.ts. */
export const gameweekSettings = defineTable({ season: v.id("seasons"), gameweek: v.number(), ...ranUnder.fields }).index("by_gameweek", ["season", "gameweek"]);

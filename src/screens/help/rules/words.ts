// Rules, every word of it (spec/12, Help; approved/help/): eight sections, each opening with its rule shown
// (Heroes.tsx), then its rules, all open. Every number is the season's own (facts.ts).
import { CAPTAIN_MULTIPLIER, captained, DOUBLE_CAPTAIN_MULTIPLIER, HIT_POINTS, TEAM_CAP, type BUFFS } from "../../../fixtures/week3";
import { sellingPrice, SALE_UNIT } from "../../../../convex/squads/budget";
import { formatWon, MINUS, oneDecimal, plural, TAG_WORD, weekName } from "../../../parts";
import { BUFFS_RULE, CAPTAIN_RULE, PRICES_RULE, RANKS_RULE, TIES_RULE } from "../../../paths";
import { REGION, SEASON_DATA } from "../../../../shared/region";
import { BANK_CAP, BENCH, BUDGET_SHORT, CAPTAIN_CHOICES, FREE_AFTER_UNLIMITED, FREE_PER_WEEK, HAS_LIMITLESS, OVERALL_CUT, PRICE_STEPS, RAISED, REOPEN_DAYS, STAR } from "../facts";
import { CAPTAIN_EXAMPLE, DEADLINE_RULE, inWords, KNOCKOUTS, KNOCKOUTS_HEAD, type Item } from "../words";

/** What opens a section: its rule shown (Heroes.tsx). */
export type Hero = "squad" | "captain" | "transfers" | "buffs" | "playoffs" | "scoring" | "deadlines" | "ranks";

/** A section: its rules in one column, or two that stand side by side on a desk. */
export interface RuleSection {
  id: string;
  title: string;
  hero: Hero;
  columns: readonly (readonly Item[])[];
}

/** The weeks, or days, transfers stay locked between the splits. */
const REOPEN = REOPEN_DAYS % 7 === 0 ? plural(REOPEN_DAYS / 7, "week") : plural(REOPEN_DAYS, "day");

/** A Captain's minus score, for what becomes of its half. */
const MINUS_EXAMPLE = -3;
/** What a Captain's points come to before the half goes, and after: `13.5 counts as 13`. */
const halfGone = (own: number, joins: string) => `${oneDecimal(own * CAPTAIN_MULTIPLIER)}${joins} as ${`${captained(own)}`.replace("-", MINUS)}`;

/** The section the guide's Full scoring table › opens. */
export const SCORING_RULE = "scoring";

/** How far the selling example's price moves, up and down, from what he was bought at. */
const SALE_MOVE = PRICE_STEPS.biggest;
/** The selling example: what he cost, then a rise and a fall, each with the price now and what he sells for. */
export const SALE = {
  bought: `bought at ${formatWon(STAR.won)}`,
  now: "Price now",
  get: "You get",
  move: formatWon(SALE_MOVE),
  rows: [
    { up: true, now: formatWon(STAR.won + SALE_MOVE), get: formatWon(sellingPrice(STAR.won, STAR.won + SALE_MOVE)) },
    { up: false, now: formatWon(STAR.won - SALE_MOVE), get: formatWon(sellingPrice(STAR.won, STAR.won - SALE_MOVE)) },
  ],
};

/** Buffs Transfers plays, which can't be when its transfers are free anyway. */
const FREE_ANYWAY = HAS_LIMITLESS ? "Remake and Limitless" : "Remake";

export const RULES: readonly RuleSection[] = [
  {
    id: "squad",
    title: "Your squad",
    hero: "squad",
    columns: [
      [
        {
          id: "starters",
          title: "Choosing your starters",
          blocks: [
            { p: `Before each deadline, pick ${inWords(CAPTAIN_CHOICES)} players and a coach to start. They score your points.` },
            { p: "Swap a starter for a bench player in his role, or for your Flex if he plays that role." },
          ],
        },
        {
          id: "positions",
          title: "Roles",
          blocks: [{ p: "You need a player in every role. Your Flex and bench can be anyone but a coach." }, { p: "A player keeps the role his team lists him in, even if he plays another for a game." }],
        },
      ],
      [
        { id: "per-team", title: "Players per team", blocks: [{ p: `No more than ${TEAM_CAP} from one ${REGION.name} team, coach included. In ${KNOCKOUTS} it's ${RAISED.teamCap}.` }] },
        {
          id: "coach",
          title: "The coach",
          blocks: [
            { p: `Your coach is a whole ${REGION.name} team under its head coach's name. It scores for what the team does, not for its players' points.` },
            { p: "If the team changes coach, you get the new one." },
            { shown: "coach" },
          ],
        },
      ],
    ],
  },
  {
    id: "captain-and-bench",
    title: "Captain and bench",
    hero: "captain",
    columns: [
      [
        {
          id: CAPTAIN_RULE,
          title: "Captain",
          blocks: [
            { p: `One of your ${inWords(CAPTAIN_CHOICES)} starting players scores ×${CAPTAIN_MULTIPLIER}. Never the coach.` },
            { p: `Halves are dropped: ${halfGone(CAPTAIN_EXAMPLE, " counts")}, and ${halfGone(MINUS_EXAMPLE, "")}.` },
            { p: "There's no vice-captain. If your Captain doesn't play that week, nobody gets his extra points, even if a bench player comes on." },
            { p: "Bench or sell him before the deadline and whoever takes his place is Captain." },
            { p: `With Double Captain, if one Captain doesn't play, the other still scores ×${DOUBLE_CAPTAIN_MULTIPLIER}.` },
          ],
        },
      ],
      [
        {
          id: "auto-subs",
          title: "When a starter doesn't play",
          blocks: [
            { p: "If a starter plays no games that week, your bench comes on once the week is over, in the order you set. Each fills the first gap he fits: his own role, then the Flex." },
            { p: "If nobody on the bench fits, or they didn't play either, that place scores nothing. Nobody comes on for a coach. No series, no points." },
            { shown: "bench" },
          ],
        },
      ],
    ],
  },
  {
    id: "transfers",
    title: "Transfers",
    hero: "transfers",
    columns: [
      [
        { id: "swaps", title: "Swapping players", blocks: [{ p: "Swap a player for anyone in any role, as long as every role is still filled. A coach only swaps for a coach." }] },
        { id: "late", title: "Joining late", blocks: [{ p: `Free and unlimited until your first deadline, then ${plural(FREE_PER_WEEK, "free transfer")} the week after.` }] },
        {
          id: "undo",
          title: "Undoing transfers",
          blocks: [
            { p: "Undo transfers up to the deadline, last confirmed first. You get back the players, their prices, your free transfers and any points." },
            { p: "Before you confirm, putting a player back costs nothing. After that, buying him back is a new transfer, so use Undo." },
          ],
        },
      ],
      [
        {
          id: PRICES_RULE,
          title: "Player prices",
          blocks: [
            { p: "Player and coach prices move once a week, at the deadline." },
            { p: `Lots of buyers push a price up. Lots of sellers bring it down. If neither moves it, his recent scores do. A move is ${formatWon(PRICE_STEPS.smallest)} to ${formatWon(PRICE_STEPS.biggest)}.` },
            { p: "A player hardly anyone picks slowly gets cheaper, down to a minimum." },
            { ex: [`Everyone wants ${STAR.name} in Week 2. At the Week 3 deadline he goes up `, { rise: formatWon(PRICE_STEPS.biggest) }, `, from ${formatWon(STAR.won)} to ${formatWon(STAR.won + PRICE_STEPS.biggest)}.`] },
            { link: "priceChanges" },
          ],
        },
        { id: "selling", title: "Selling", blocks: [{ p: `You get what you paid plus half of any rise, rounded down to ${formatWon(SALE_UNIT)}. If his price has dropped, you get the lower price.` }, { shown: "selling" }] },
      ],
    ],
  },
  {
    id: BUFFS_RULE,
    title: "Buffs",
    hero: "buffs",
    columns: [
      [
        {
          id: "when-to-play",
          title: "When you can play one",
          blocks: [
            { p: "One of each per split, and one a week at most. Any left when the split ends are gone." },
            { p: `${FREE_ANYWAY} can't be played when transfers are already unlimited.` },
            ...(HAS_LIMITLESS ? [{ p: "Limitless still needs a player in every role." }] : []),
          ],
        },
      ],
      [
        {
          id: "already-made",
          title: "Transfers you've already made",
          blocks: [
            { lead: "Remake", p: "makes them free and gives back any points they cost. Your free transfers still carry over." },
            ...(HAS_LIMITLESS
              ? [{ lead: "Limitless", p: `doesn't. An extra transfer you made before it still costs ${HIT_POINTS} points, and that player is in the squad you get back. Undo that transfer before you play Limitless. You can't afterwards.` }]
              : []),
          ],
        },
      ],
    ],
  },
  {
    id: "playoffs",
    title: "Playoffs and splits",
    hero: "playoffs",
    columns: [
      [
        {
          id: "between-splits",
          title: "Between the splits",
          blocks: [
            { p: `Transfers lock when a split ends and open again, free and unlimited, ${REOPEN} before the next split's first deadline. You start with an empty squad, the full budget and new prices.` },
            { p: "Miss that first deadline and you score zero for the week. You can still pick a team for the next one." },
          ],
        },
      ],
    ],
  },
  {
    id: SCORING_RULE,
    title: "Scoring",
    hero: "scoring",
    columns: [
      [
        {
          id: "player-scoring",
          title: "Players, each game",
          blocks: [
            { shown: "playerPoints" },
            { p: "No points just for playing, or for winning. Kills and deaths go by the role he plays in that game, not the one he's listed in." },
            { p: "If a game ends before the gold lead is checked, everyone on the winning team gets the point." },
          ],
        },
        {
          id: "coach-scoring",
          title: "The coach",
          blocks: [{ shown: "coachPoints" }, { p: `Its best ${inWords(SEASON_DATA.settings.scoring.series.bestGames)} games count, plus the series. If both teams are level on drakes, barons or elders, neither gets that point.` }],
        },
        {
          id: "live",
          title: "Live and final points",
          blocks: [
            { p: "Kills, deaths, assists, gold and anything else on the live feed count as they happen, marked Live." },
            { p: `After the series, points read ${TAG_WORD.notFinal} until the full stats are in. That takes about 3 hours, sometimes until the next day. League tables move then.` },
            { p: "If the live feed goes down, live points stop until it's back. You still get your final points." },
          ],
        },
      ],
    ],
  },
  {
    id: "deadlines",
    title: "Deadlines",
    hero: "deadlines",
    columns: [[{ id: "saving", title: "What has to be saved", blocks: [{ p: `Starters, Captain, bench order, transfers and buffs. ${DEADLINE_RULE}` }] }]],
  },
  {
    id: "leagues-and-ranks",
    title: "Leagues and ranks",
    hero: "ranks",
    columns: [
      [
        {
          id: RANKS_RULE,
          title: "Your rank",
          blocks: [{ p: "Your place in Overall, as a League of Legends tier. No other league has tiers. You're Unranked until your first week is final." }, { p: "Iron to Diamond each have four divisions, IV up to I." }, { shown: "divisions" }],
        },
      ],
      [
        {
          id: "leagues",
          title: "Leagues you're in",
          blocks: [
            { p: `You're in three from the start: Overall, your country's and your favourite ${REGION.name} team's.` },
            { p: `You can change your favourite team until your first ${REGION.name} deadline. Your country locks at your first deadline in either league.` },
          ],
        },
        {
          id: "private",
          title: "Private leagues",
          blocks: [
            { p: `Start one and send your friends the code or the link. It counts from the week you choose, and any number can join. You can be in up to ${SEASON_DATA.settings.privateLeagueCap}.` },
            { p: "Whoever made it can rename it, remove someone or delete it. Anyone else can leave." },
          ],
        },
        { id: TIES_RULE, title: "Same points", blocks: [{ steps: ["Fewer transfers made, leaving out weeks when they were unlimited", "More points from Captains", "Lower team value: your squad plus the budget you have left", "Team made first"] }] },
        {
          id: "tables",
          title: "Tables and splits",
          blocks: [
            { p: "Every league ranks total points, with one table for the season and one for each split." },
            ...(OVERALL_CUT ? [{ p: `In ${OVERALL_CUT.into}, Overall is cut in two: the top half from ${OVERALL_CUT.from} go into Legend, the rest into Rise. Everyone keeps their points. Join in ${OVERALL_CUT.into} and you start in Rise.` }] : []),
          ],
        },
      ],
    ],
  },
];

/** Addresses the page has had before, and where each rule is now: an old link still lands on it. */
export const MOVED: Readonly<Record<string, string>> = { "squad-size": "squad", budget: "squad", flex: "positions" };

/** The squad's figures: its players, its budget and the most from one team, each with what goes under it. */
export const SQUAD_WORDS = {
  flex: "Any role",
  coach: "A whole team",
  bench: "Bench",
  benchPlayers: `${plural(BENCH, "player")}, any role`,
  players: "players",
  andCoach: "and 1 coach",
  budget: "budget",
  perTeam: "from one team",
  /** `₩110m in the playoffs`. */
  raised: (limit: string | number) => `${limit} in ${KNOCKOUTS}`,
};

/** A Captain's points for the sum beside him, and the same under Double Captain. */
const SUM_EXAMPLE = 10;
export const SUMS = {
  own: SUM_EXAMPLE,
  captain: { name: "Captain", times: CAPTAIN_MULTIPLIER, total: captained(SUM_EXAMPLE) },
  double: { name: "Double Captain", word: "Two Captains", times: DOUBLE_CAPTAIN_MULTIPLIER, total: SUM_EXAMPLE * DOUBLE_CAPTAIN_MULTIPLIER },
};

/** The transfers a week gives, first to last. */
export const TRANSFER_FACTS: readonly (readonly [when: string, figure: string])[] = [
  [`Before ${weekName(1)}`, "Unlimited"],
  [weekName(2), `${FREE_AFTER_UNLIMITED} free`],
  ["Every week after", `${FREE_PER_WEEK} free`],
  ["Unused ones carry over", `Up to ${BANK_CAP}`],
  ["Each extra", `${MINUS}${HIT_POINTS} pts`],
];

/** Each buff in Rules: what it does, where it is played, what the next week brings, and whether it can be cancelled (spec/06). */
export const BUFF_FACTS: Record<(typeof BUFFS)[number], { does: string; on: string; after: string; cancel: string }> = {
  Remake: { does: "Free, unlimited transfers this week", on: "Transfers", after: "You keep the new squad", cancel: "No" },
  Limitless: { does: "No budget or team limit, and free unlimited transfers", on: "Transfers", after: "You get back the squad and budget you had before it", cancel: "No" },
  "Double Captain": { does: `A second Captain; both score ×${DOUBLE_CAPTAIN_MULTIPLIER}`, on: "Pick Team", after: "Back to one Captain", cancel: "Until the deadline" },
};
export const BUFF_FACT_HEADS = { on: "Play it on", after: "Next week", cancel: "Cancel it" };

/** A normal week beside the knockouts'; a figure that changes is set large. */
export const PLAYOFFS = {
  heads: ["Normal weeks", KNOCKOUTS_HEAD],
  rows: [
    ...(RAISED.budget === null ? [] : [{ name: "Budget", normal: BUDGET_SHORT, raised: RAISED.budget, changes: true }]),
    { name: "From one team", normal: `${TEAM_CAP}`, raised: `${RAISED.teamCap}`, changes: true },
    { name: "Free transfers", normal: `${FREE_PER_WEEK} a week`, raised: "The same", changes: false },
    { name: "Buffs", normal: "One a week at most", raised: "The same", changes: false },
  ],
};

/** The series a player's best games are shown in. */
export const SERIES_WORDS = { dropped: "Dropped", best: (games: number) => `His best ${inWords(games)} games in a series count, even in a best of 5.` };

/** The bench example: who is missing, and what each bench player does about it. */
export const BENCH_WORDS = { missing: "Didn't play", order: (n: number) => `Bench ${n}`, noGap: "no gap", comesOn: "comes on" };

/** Where each tier starts: `Top 4.4%`; all of it is everyone. */
export const TIER_WORDS = { starts: "Where each tier starts", top: (percent: number) => (percent >= 100 ? "Everyone" : `Top ${percent}%`) };

/** A rule's copy mark, for a screen reader: `Copy link: Captain`. */
export const copyRule = (link: string, rule: string) => `${link}: ${rule}`;

// The Following picture's made-up Split 1 Week 3 (docs/design/approved/following/), mid-week.
// Names, teams and numbers are examples, not roster data. Cheer and jeer lines are the unapproved drafts
// (docs/research/truck-lines.md), filled with each receiver's numbers.
import { FOLLOWED_WEEK3, MANAGERS, WEEK3_SO_FAR } from "../../fixtures/managers";
import { cardOf } from "../../fixtures/players";
import { seriesById } from "../../fixtures/series";
import { CAPTAIN_MULTIPLIER, HIT_POINTS, statsOf, WEEK2_SERIES, WEEK3_DEADLINE, WEEK3_SERIES_AT_POINTS, type BuffName, type Series } from "../../fixtures/week3";
import { SEASON_DATA } from "../../../shared/region";
import type { BuffEffect } from "../../../convex/squads/buffs";
import type { FeedBuff, FollowingData, SeriesItem, SeriesPlayer, Swap } from "./feed";

/** A player's points in a series, his team the Stats list's. */
const played = (name: string, points: number, captain?: SeriesPlayer["captain"]): SeriesPlayer => ({ name, team: statsOf(name).team, go: cardOf(name), points, ...(captain && { captain }) });

/** A swap, each player's team the Stats list's. */
const swap = (out: string, into: string, soFar: number): Swap => ({ out, in: into, soFar, teams: { out: statsOf(out).team, in: statsOf(into).team }, go: { out: cardOf(out), in: cardOf(into) } });

/** A buff as the feed will send it (#89): its name and its effect, the season's data's. */
function buffOf(name: BuffName): FeedBuff {
  const effect = SEASON_DATA.settings.buffs.find((buff) => buff.name === name)?.effect;
  if (effect === undefined) throw new Error(`The season data holds no ${name}.`);
  return { name, effect: effect as BuffEffect };
}

const { joe: JOE, tom: TOM, sam: SAM, priya: PRIYA } = MANAGERS;
/** The team each supports, whose crest stands by their name. */
const MINJI = { ...MANAGERS.minji, supports: "GEN" } as const;
const JAE = { ...MANAGERS.jae, supports: "KRX" } as const;
const DAN = { ...MANAGERS.dan, supports: "HLE" } as const;
const ELLA = { ...MANAGERS.ella, supports: "T1" } as const;

/** A series' teams and score, as the shared fixture holds them. */
function scored(list: readonly Series[], seriesId: string): Pick<SeriesItem, "seriesId" | "home" | "away" | "score"> {
  const s = seriesById(list, seriesId);
  if (!s.score) throw new Error(`No series ${seriesId} with a score.`);
  return { seriesId, home: s.home, away: s.away, score: s.score };
}

const week3 = (seriesId: string) => scored(WEEK3_SERIES_AT_POINTS, seriesId);

/** A dated line: a day, its date and a time (plate.md, Rules 8). */
const DEADLINE = { local: `${WEEK3_DEADLINE.day} ${WEEK3_DEADLINE.time}` };
const WEEK2_GEN_BRO = scored(WEEK2_SERIES, "w2-wed-2");
const WEEK2_ENDED = { local: "Sun 10 Jan 12:30pm" } as const;

export const FOLLOWING: FollowingData = {
  week: 3,
  followCap: SEASON_DATA.settings.followCap,
  captainMultiplier: CAPTAIN_MULTIPLIER,
  feed: [
    {
      week: 3,
      notFinal: true,
      deadline: DEADLINE,
      cheerable: true,
      items: [
        {
          kind: "series",
          id: "f1",
          manager: MINJI,
          points: FOLLOWED_WEEK3.minji.points,
          ...week3(FOLLOWED_WEEK3.minji.seriesId),
          players: [played("Kiin", 5), played("Canyon", 7), played("Chovy", 8)],
          ended: { local: "Sat 16 Jan 10:20am" },
        },
        {
          kind: "series",
          id: "f2",
          manager: JAE,
          points: FOLLOWED_WEEK3.jae.points,
          ...week3(FOLLOWED_WEEK3.jae.seriesId),
          players: [played("Rich", 4), played("ucal", 2, {}), played("Lehends", 3)],
          ended: { local: "Fri 15 Jan 1:00pm" },
        },
        {
          kind: "series",
          id: "f3",
          manager: DAN,
          points: FOLLOWED_WEEK3.dan.points,
          ...week3(FOLLOWED_WEEK3.dan.seriesId),
          players: [played("Oner", 11), played("Faker", 18, { before: 12 }), played("Keria", 5)],
          ended: { local: "Wed 13 Jan 10:20am" },
        },
        {
          kind: "deadline",
          id: "f4",
          manager: MINJI,
          buff: buffOf("Double Captain"),
          transfers: 5,
          hit: 3 * HIT_POINTS,
          swaps: [
            swap("Doran", "Kiin", 9),
            swap("Oner", "Canyon", 2),
            swap("Bdd", "Chovy", 3),
            swap("Peyz", "Ruler", 4),
            swap("Lehends", "Keria", -1),
          ],
        },
        {
          kind: "deadline",
          id: "f5",
          manager: DAN,
          transfers: 2,
          hit: HIT_POINTS,
          swaps: [
            swap("Lucid", "Oner", 0),
            swap("Chovy", "Faker", 24),
          ],
        },
      ],
    },
    {
      week: 2,
      cheerable: false,
      items: [
        {
          kind: "series",
          id: "f7",
          manager: JAE,
          points: 21,
          ...WEEK2_GEN_BRO,
          bigCaptain: true,
          players: [played("Ruler", 21, { before: 14 })],
          ended: WEEK2_ENDED,
        },
        {
          kind: "series",
          id: "f8",
          manager: MINJI,
          points: 21,
          ...WEEK2_GEN_BRO,
          players: [played("Chovy", 21)],
          ended: WEEK2_ENDED,
        },
      ],
    },
  ],
  requests: [ELLA, JOE],
  cheers: [
    { id: "t1", kind: "cheer", text: "Chovy CS. Ruler DPS. Your squad.", from: MINJI },
    { id: "t2", kind: "jeer", text: "This jeer was funded by your −6.", from: DAN },
  ],
  following: [MINJI, DAN, JAE],
  waiting: [],
  followers: [MINJI, DAN, TOM, SAM, PRIYA],
  blocked: [],
  sent: { dan: "cheer" },
  receivers: {
    jae: {
      pointsSoFar: WEEK3_SO_FAR.jae,
      lines: [
        { id: "c13", kind: "cheer", text: "CHOVY CS. RULER DPS. YOUR SQUAD." },
        { id: "c18", kind: "cheer", text: "AUTO-SUB SAVIOUR? NO, MATE. YOU ARE." },
        { id: "p01", kind: "jeer", text: "MANAGEMENT MUST EXPLAIN THIS CAPTAIN PICK. 2 PTS." },
        { id: "p15", kind: "jeer", text: "NO TRANSFER AGAIN. IS ANYONE AT HEADQUARTERS?" },
        { id: "p16", kind: "jeer", text: "SET AND FORGET IS NOT A PHILOSOPHY. IT'S A NAP." },
        { id: "p24", kind: "jeer", text: `${WEEK3_SO_FAR.jae} POINTS. WE ARE NOT ANGRY. WE ARE GUTTED.` },
        { id: "p26", kind: "jeer", text: "THE TEMPLATE WAS RIGHT THERE, MATE." },
      ],
    },
    minji: {
      pointsSoFar: WEEK3_SO_FAR.minji,
      lines: [
        { id: "c09", kind: "cheer", text: "DOUBLE CAPTAIN IN WEEK 3? BIG PLAY." },
        { id: "c13", kind: "cheer", text: "CHOVY CS. RULER DPS. YOUR SQUAD." },
        { id: "p26", kind: "jeer", text: "THE TEMPLATE WAS RIGHT THERE, MATE." },
        { id: "p29", kind: "jeer", text: "MANAGEMENT IS STILL IN BASE. RECALL IS NOT A PLAN." },
      ],
    },
  },
};

/** A manager new to Following: no one followed, no requests, nothing received, no one following. */
export const FOLLOWING_EMPTY: FollowingData = { ...FOLLOWING, feed: [], requests: [], cheers: [], following: [], waiting: [], followers: [], blocked: [], sent: {}, receivers: {} };

/** The same, with one request sent and not answered. */
export const FOLLOWING_WAITING: FollowingData = { ...FOLLOWING_EMPTY, waiting: [MINJI] };

/** The cheer picker as drawn (approved/following/, Drawn before the reskin): opened from Deft Tomorrow's row, Jeer picked. */
export const PICKER_AS_DRAWN = { managerId: JAE.id, kind: "jeer", lineId: "p01" } as const;

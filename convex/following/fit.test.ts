import { WON_PER_M } from "../../shared/money";
import { describe, expect, test } from "vitest";
import draftLines from "../../data/cheer-lines.json";
import type { Id } from "../_generated/dataModel";
import { bandCuts, fillLine, fillNames, linesThatFit, NAMES_FILLED_ON_READ, scoreBand, type Receiver, type ReceiverWeek } from "./fit";
import { LINE_SETTINGS } from "./following.fixture";
import { LCK_2027, LEC_2027 } from "../world/season";
import { addLine, approveLine, type CheerLine, type NewLine } from "./lines";

/** The draft set, every line waiting. */
const waiting = (draftLines as NewLine[]).reduce(addLine, [] as CheerLine[]);
/** The draft set, every line approved. */
const draft: CheerLine[] = (() => {
  return waiting.reduce((lines, line) => approveLine(lines, line.id), waiting);
})();

const OFFICE = { id: "office" as Id<"leagues">, name: "Office" };

/** A middling week that fits no trigger but "any". */
const quiet: ReceiverWeek = {
  points: 45,
  band: "middle",
  hits: 0,
  transfers: 1,
  rankMove: 0,
  buffPlayed: false,
  globalAverage: 45,
  captain: { name: "Chovy", points: 9, bestSeries: 6 },
  starters: [
    { name: "Chovy", price: 12 * WON_PER_M, points: 9 },
    { name: "Zeus", price: 10 * WON_PER_M, points: 8 },
  ],
  benchPoints: 3,
};

function receiver(week: Partial<ReceiverWeek> | null, leagues: Partial<Receiver["leagues"]> = {}, currency = "₩"): Receiver {
  return {
    team: "Minji FC",
    currency,
    week: week === null ? null : { ...quiet, ...week },
    leagues: { topOf: [], bottomOf: [], ...leagues },
  };
}

function fitIds(kind: "cheer" | "jeer", who: Receiver): string[] {
  return linesThatFit(draft, kind, who, LINE_SETTINGS).map((one) => one.line.id);
}

const anyJeer = ["p26", "p27", "p28", "p29", "p30", "p31"];

describe("lines that fit the receiver's week (spec/14, Lines)", () => {
  test("a quiet week fits only any-week lines", () => {
    expect(fitIds("jeer", receiver({}))).toEqual(anyJeer);
  });

  test("each trigger fits its week (Craig's answers on #90)", () => {
    const cases: [Partial<ReceiverWeek>, Partial<Receiver["leagues"]>, "cheer" | "jeer", string][] = [
      // Faker as the Captain on 3 after the ×1.5 is no blank; on 2 he is.
      [{ captain: { name: "Faker", points: 2, bestSeries: 2 } }, {}, "jeer", "p01"],
      [{ captain: { name: "Faker", points: 30, bestSeries: 21 } }, {}, "cheer", "c01"],
      [{ hits: 6 }, {}, "jeer", "p05"],
      [{ rankMove: -12_000 }, {}, "jeer", "p08"],
      [{ rankMove: 12_000 }, {}, "cheer", "c03"],
      [{}, { bottomOf: [OFFICE] }, "jeer", "p11"],
      [{}, { topOf: [OFFICE] }, "cheer", "c06"],
      [{ benchPoints: 18 }, {}, "jeer", "p13"],
      [{ transfers: 0 }, {}, "jeer", "p15"],
      [{ buffPlayed: true, points: 40 }, {}, "jeer", "p18"],
      [{ buffPlayed: true, points: 45 }, {}, "cheer", "c08"],
      [{ starters: [{ name: "Chovy", price: 12 * WON_PER_M, points: 2 }, { name: "Zeus", price: 10 * WON_PER_M, points: 8 }] }, {}, "jeer", "p20"],
      [{ band: "high" }, {}, "cheer", "c11"],
      [{ band: "low" }, {}, "jeer", "p23"],
    ];
    for (const [week, leagues, kind, id] of cases) expect(fitIds(kind, receiver(week, leagues))).toContain(id);
    expect(fitIds("jeer", receiver({ captain: { name: "Faker", points: 3, bestSeries: 3 } }))).not.toContain("p01");
  });

  test("a dear player's flop is the dearest starter's, not a cheaper one's", () => {
    const cheapFlop = { starters: [{ name: "Chovy", price: 12 * WON_PER_M, points: 9 }, { name: "Zeus", price: 10 * WON_PER_M, points: 1 }] };
    expect(fitIds("jeer", receiver(cheapFlop))).not.toContain("p20");
  });

  // spec/14-following.md:72: "Before the first week is final, only any-week lines show."
  test("no shared league, no league lines; before a final week, only any-week lines, top of a league or not (AC-124)", () => {
    expect(fitIds("cheer", receiver({ rankMove: 5 })).filter((id) => ["c06", "c07"].includes(id))).toEqual([]);
    expect(fitIds("jeer", receiver(null))).toEqual(anyJeer);
    expect(fitIds("jeer", receiver(null, { bottomOf: [OFFICE] }))).toEqual(anyJeer);
    expect(fitIds("cheer", receiver(null, { topOf: [OFFICE] }))).toEqual(fitIds("cheer", receiver(null)));
  });

  test("an unapproved line never fits", () => {
    expect(linesThatFit(waiting, "jeer", receiver({}), LINE_SETTINGS)).toEqual([]);
  });

  test("a top-10% score is high, a bottom-10% one low, level with the cut-off counts", () => {
    const scores = Array.from({ length: 20 }, (_, i) => i * 5); // 0 to 95
    expect(scoreBand(90, bandCuts(scores, 0.1))).toBe("high");
    expect(scoreBand(85, bandCuts(scores, 0.1))).toBe("middle");
    expect(scoreBand(5, bandCuts(scores, 0.1))).toBe("low");
  });
});

describe("a line fills in the receiver's own numbers (spec/14, Lines)", () => {
  const line = (id: string) => draft.find((one) => one.id === id)!;

  test("a dear flop's price, in m as money shows everywhere", () => {
    const flopWeek = receiver({ starters: [{ name: "Chovy", price: 12 * WON_PER_M, points: 1 }] });
    expect(fillLine(line("p20"), flopWeek, LINE_SETTINGS)).toBe("₩12.0M SPENT. WE DEMAND TO SEE THE SPREADSHEET.");
  });

  test("in the LEC, the price is in its own money (spec/16, The LEC; #1018)", () => {
    const flopWeek = receiver({ starters: [{ name: "Caps", price: 12 * WON_PER_M, points: 1 }] }, {}, LEC_2027.competition.currency);
    expect(fillLine(line("p20"), flopWeek, LINE_SETTINGS)).toBe("€12.0M SPENT. WE DEMAND TO SEE THE SPREADSHEET.");
    expect(fillLine(line("p21"), flopWeek, LINE_SETTINGS)).toBe("€12.0M ON ONE PICK. WHO APPROVED THIS BUDGET?");
  });

  test("the lines are every region's, so none names a league (#1018)", () => {
    const leagues = [LCK_2027, LEC_2027].map((season) => season.competition.name);
    for (const { text } of draft) for (const league of leagues) expect(text).not.toMatch(new RegExp(`\\b${league}\\b`, "i"));
  });

  test("no line holds hangul (Craig, 23 Dec 2026)", () => {
    for (const { id, text } of draft) expect(text, id).not.toMatch(/\p{Script=Hangul}/u);
  });

  test("hits, rank moves, leagues, the Captain and the team", () => {
    expect(fillLine(line("p05"), receiver({ hits: 12 }), LINE_SETTINGS)).toBe("THIS TRUCK WAS FUNDED BY YOUR -12.");
    expect(fillLine(line("p08"), receiver({ rankMove: -12_345 }), LINE_SETTINGS)).toBe("RED ARROW, 12,345. TAKE RESPONSIBILITY.");
    expect(fillLine(line("p11"), receiver({}, { bottomOf: [OFFICE] }), LINE_SETTINGS)).toBe("LAST IN Office. PAST GLORY IS ALL WE HAVE LEFT.");
    expect(fillLine(line("c01"), receiver({ captain: { name: "Faker", points: 30, bestSeries: 21 } }), LINE_SETTINGS)).toBe(
      "30 FROM Faker. WELL PLAYED.",
    );
    expect(fillLine(line("c11"), receiver({ points: 88 }), LINE_SETTINGS)).toBe("88 POINTS. A COFFEE TRUCK FOR Minji FC.");
  });

  test("a stored line keeps its team and league to fill in when read, as they are named then (#1228)", () => {
    const stored = fillLine(line("c11"), receiver({ points: 88 }), LINE_SETTINGS, NAMES_FILLED_ON_READ)!;
    expect(stored).toBe("88 POINTS. A COFFEE TRUCK FOR {team}.");
    expect(fillNames(stored, line("c11").text, { team: "Team 48213" })).toBe("88 POINTS. A COFFEE TRUCK FOR Team 48213.");
    const last = fillLine(line("p11"), receiver({}, { bottomOf: [OFFICE] }), LINE_SETTINGS, NAMES_FILLED_ON_READ)!;
    expect(fillNames(last, line("p11").text, { league: "Pub" })).toBe("LAST IN Pub. PAST GLORY IS ALL WE HAVE LEFT.");
    // A name kept must still have a value when sent.
    expect(fillLine(line("p11"), receiver({}), LINE_SETTINGS, NAMES_FILLED_ON_READ)).toBeUndefined();
    // A name that is gone, and one stored before it kept its names, show nothing; a line naming neither reads as stored.
    expect(fillNames(last, line("p11").text, {})).toBeUndefined();
    expect(fillNames("88 POINTS. A COFFEE TRUCK FOR Minji FC.", line("c11").text, { team: "Team 48213" })).toBeUndefined();
    expect(fillNames("RED ARROW, 12,345. TAKE RESPONSIBILITY.", line("p08").text, {})).toBe("RED ARROW, 12,345. TAKE RESPONSIBILITY.");
  });

  test("a line whose numbers the week lacks doesn't fill", () => {
    expect(fillLine(line("p24"), receiver(null), LINE_SETTINGS)).toBeUndefined();
    expect(fillLine(line("c16"), receiver(null), LINE_SETTINGS)).toBe("Minji FC: A DIFFERENTIAL IN A TEMPLATE WORLD.");
  });
});

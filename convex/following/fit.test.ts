import { WON_PER_M } from "../../shared/money";
import { describe, expect, test } from "vitest";
import draftJson from "../../docs/research/truck-lines.json?raw";
import { fillLine, linesThatFit, pickWeighted, scoreBand, type Receiver, type ReceiverWeek } from "./fit";
import { LINE_SETTINGS } from "./following.fixture";
import { approveLine, seedLines, type NewLine, type CheerLine } from "./lines";

/** The draft set, every line approved. */
const draft: CheerLine[] = (() => {
  const seeded = seedLines(JSON.parse(draftJson) as NewLine[]);
  return seeded.reduce((lines, line) => approveLine(lines, line.id), seeded);
})();

/** A middling week that fits no trigger but "any". */
const quiet: ReceiverWeek = {
  points: 45,
  band: "middle",
  hits: 0,
  transfers: 1,
  rankMove: 0,
  buffPlayed: false,
  globalAverage: 45,
  carry: { name: "Chovy", points: 9, bestSeries: 6 },
  starters: [
    { name: "Chovy", price: 12 * WON_PER_M, points: 9 },
    { name: "Zeus", price: 10 * WON_PER_M, points: 8 },
  ],
  benchPoints: 3,
};

function receiver(week: Partial<ReceiverWeek> | null, leagues: Partial<Receiver["leagues"]> = {}): Receiver {
  return {
    team: "Minji FC",
    week: week === null ? null : { ...quiet, ...week },
    leagues: { topOf: [], bottomOf: [], ...leagues },
  };
}

function fitIds(kind: "cheer" | "jeer" | "sponsor", who: Receiver): string[] {
  return linesThatFit(draft, kind, who, LINE_SETTINGS).map((one) => one.line.id);
}

const anyJeer = ["p26", "p27", "p28", "p29", "p30", "p31"];

describe("lines that fit the receiver's week (spec/14, Lines)", () => {
  test("a quiet week fits only any-week lines", () => {
    expect(fitIds("jeer", receiver({}))).toEqual(anyJeer);
  });

  test("each trigger fits its week (Craig's answers on #90)", () => {
    const cases: [Partial<ReceiverWeek>, Partial<Receiver["leagues"]>, "cheer" | "jeer", string][] = [
      // Faker as the Carry on 3 after the ×1.5 is no blank; on 2 he is.
      [{ carry: { name: "Faker", points: 2, bestSeries: 2 } }, {}, "jeer", "p01"],
      [{ carry: { name: "Faker", points: 30, bestSeries: 21 } }, {}, "cheer", "c01"],
      [{ hits: 6 }, {}, "jeer", "p05"],
      [{ rankMove: -12_000 }, {}, "jeer", "p08"],
      [{ rankMove: 12_000 }, {}, "cheer", "c03"],
      [{}, { bottomOf: ["Office"] }, "jeer", "p11"],
      [{}, { topOf: ["Office"] }, "cheer", "c06"],
      [{ benchPoints: 18 }, {}, "jeer", "p13"],
      [{ transfers: 0 }, {}, "jeer", "p15"],
      [{ buffPlayed: true, points: 40 }, {}, "jeer", "p18"],
      [{ buffPlayed: true, points: 45 }, {}, "cheer", "c08"],
      [{ starters: [{ name: "Chovy", price: 12 * WON_PER_M, points: 2 }, { name: "Zeus", price: 10 * WON_PER_M, points: 8 }] }, {}, "jeer", "p20"],
      [{ band: "high" }, {}, "cheer", "c11"],
      [{ band: "low" }, {}, "jeer", "p23"],
    ];
    for (const [week, leagues, kind, id] of cases) expect(fitIds(kind, receiver(week, leagues))).toContain(id);
    expect(fitIds("jeer", receiver({ carry: { name: "Faker", points: 3, bestSeries: 3 } }))).not.toContain("p01");
  });

  test("a dear player's flop is the dearest starter's, not a cheaper one's", () => {
    const cheapFlop = { starters: [{ name: "Chovy", price: 12 * WON_PER_M, points: 9 }, { name: "Zeus", price: 10 * WON_PER_M, points: 1 }] };
    expect(fitIds("jeer", receiver(cheapFlop))).not.toContain("p20");
  });

  // spec/14-following.md:72: "Before the first week is final, only any-week lines show."
  test("no shared league, no league lines; before a final week, only any-week lines, top of a league or not (AC-124)", () => {
    expect(fitIds("cheer", receiver({ rankMove: 5 })).filter((id) => ["c06", "c07"].includes(id))).toEqual([]);
    expect(fitIds("jeer", receiver(null))).toEqual(anyJeer);
    expect(fitIds("jeer", receiver(null, { bottomOf: ["Office"] }))).toEqual(anyJeer);
    expect(fitIds("cheer", receiver(null, { topOf: ["Office"] }))).toEqual(fitIds("cheer", receiver(null)));
  });

  test("an unapproved line never fits", () => {
    expect(linesThatFit(seedLines(JSON.parse(draftJson) as NewLine[]), "jeer", receiver({}), LINE_SETTINGS)).toEqual([]);
  });

  test("a top-10% score is high, a bottom-10% one low, level with the cut-off counts", () => {
    const scores = Array.from({ length: 20 }, (_, i) => i * 5); // 0 to 95
    expect(scoreBand(90, scores, 0.1)).toBe("high");
    expect(scoreBand(85, scores, 0.1)).toBe("middle");
    expect(scoreBand(5, scores, 0.1)).toBe("low");
  });

  test("a line is drawn by its weight", () => {
    const fitting = linesThatFit(draft, "cheer", receiver(null), LINE_SETTINGS).filter((one) => ["c13", "c19"].includes(one.line.id));
    // c13 weighs 3 and c19 1: the first three quarters draw c13.
    expect(pickWeighted(fitting, 0.74)?.line.id).toBe("c13");
    expect(pickWeighted(fitting, 0.75)?.line.id).toBe("c19");
    expect(pickWeighted([], 0.5)).toBeUndefined();
  });
});

describe("a line fills in the receiver's own numbers (spec/14, Lines)", () => {
  const line = (id: string) => draft.find((one) => one.id === id)!;

  test("a dear flop's price, in m as money shows everywhere", () => {
    const flopWeek = receiver({ starters: [{ name: "Chovy", price: 12 * WON_PER_M, points: 1 }] });
    expect(fillLine(line("p20"), flopWeek, LINE_SETTINGS)).toBe("₩12.0M SPENT. WE DEMAND TO SEE THE SPREADSHEET.");
  });

  test("hits, rank moves, leagues, the Carry and the team", () => {
    expect(fillLine(line("p05"), receiver({ hits: 12 }), LINE_SETTINGS)).toBe("THIS TRUCK WAS FUNDED BY YOUR -12.");
    expect(fillLine(line("p08"), receiver({ rankMove: -12_345 }), LINE_SETTINGS)).toBe("RED ARROW, 12,345. 책임져라 (TAKE RESPONSIBILITY).");
    expect(fillLine(line("p11"), receiver({}, { bottomOf: ["Office"] }), LINE_SETTINGS)).toBe("LAST IN Office. PAST GLORY IS ALL WE HAVE LEFT.");
    expect(fillLine(line("c01"), receiver({ carry: { name: "Faker", points: 30, bestSeries: 21 } }), LINE_SETTINGS)).toBe(
      "30 FROM Faker. 수고했어요 (WELL PLAYED)!",
    );
    expect(fillLine(line("c11"), receiver({ points: 88 }), LINE_SETTINGS)).toBe("88 POINTS! 커피차 (COFFEE TRUCK) FOR Minji FC!");
  });

  test("a line whose numbers the week lacks doesn't fill", () => {
    expect(fillLine(line("p24"), receiver(null), LINE_SETTINGS)).toBeUndefined();
    expect(fillLine(line("c16"), receiver(null), LINE_SETTINGS)).toBe("Minji FC: A DIFFERENTIAL IN A TEMPLATE WORLD.");
  });
});

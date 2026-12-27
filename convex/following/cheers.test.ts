import { describe, expect, test } from "vitest";
import type { Receiver } from "./fit";
import { following, LINE_SETTINGS, NO_FOLLOWS } from "./following.fixture";
import { block, type Follows } from "./follows";
import { addLine, approveLine, type NewLine, type CheerLine } from "./lines";
import { cheerToSend, type CheerSend } from "./cheers";
import { refusal } from "../refusal.setup";

const GAMEWEEK = 4;

const rows: NewLine[] = [
  { id: "c1", kind: "cheer", text: "{points} POINTS! 화이팅!", trigger: "any", weight: 1 },
  { id: "p1", kind: "jeer", text: "THIS TRUCK WAS FUNDED BY YOUR -{hits}.", trigger: "took_hits", weight: 1 },
];
const lines: CheerLine[] = rows.reduce<CheerLine[]>((all, row) => approveLine(addLine(all, row), row.id), []);

const minji: Receiver = {
  team: "Minji FC",
  currency: "₩",
  week: {
    points: 58,
    band: "middle",
    hits: 0,
    transfers: 1,
    rankMove: 0,
    buffPlayed: false,
    globalAverage: 45,
    captain: null,
    starters: [],
    benchPoints: 0,
  },
  leagues: { topOf: [], bottomOf: [] },
};

/** Jun follows Minji; Minji doesn't follow Jun. */
const follows: Follows = following(NO_FOLLOWS, "jun", "minji");

const cheer: CheerSend = { from: "jun", to: "minji", kind: "cheer", lineId: "c1", gameweek: GAMEWEEK };

describe("cheers (spec/14, Cheers and jeers)", () => {
  test("a manager sends a cheer or jeer to anyone they follow, once per gameweek", async () => {
    const sent = cheerToSend([], follows, cheer, lines, minji, LINE_SETTINGS);
    expect(sent).toEqual({ kind: "cheer", from: "jun", to: "minji", gameweek: GAMEWEEK, lineId: "c1", text: "58 POINTS! 화이팅!" });
    expect(await refusal(() => cheerToSend([sent], follows, cheer, lines, minji, LINE_SETTINGS))).toEqual({ rule: "alreadySent" });
    expect(cheerToSend([sent], follows, { ...cheer, gameweek: GAMEWEEK + 1 }, lines, minji, LINE_SETTINGS)).toMatchObject({ gameweek: GAMEWEEK + 1 });
  });

  test("never to someone not followed, or who has blocked you", async () => {
    const back = { ...cheer, from: "minji", to: "jun" };
    expect(await refusal(() => cheerToSend([], follows, back, lines, minji, LINE_SETTINGS))).toEqual({ rule: "notFollowing" });
    expect(await refusal(() => cheerToSend([], block(follows, "minji", "jun"), cheer, lines, minji, LINE_SETTINGS))).toEqual({ rule: "notFollowing" });
  });

  test("only with a line that fits the receiver's week", async () => {
    const jeer = { ...cheer, kind: "jeer" as const, lineId: "p1" };
    expect(await refusal(() => cheerToSend([], follows, jeer, lines, minji, LINE_SETTINGS))).toEqual({ rule: "lineDoesNotFit", lineId: "p1" });
    const hit = { ...minji, week: { ...minji.week!, hits: 6 } };
    expect(cheerToSend([], follows, jeer, lines, hit, LINE_SETTINGS).text).toBe("THIS TRUCK WAS FUNDED BY YOUR -6.");
  });
});

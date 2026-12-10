import { describe, expect, test } from "vitest";
import { entryWeek } from "../leagues/leagues.fixture";
import type { LeagueMember } from "../leagues/tables";
import type { Receiver } from "./fit";
import { following, LINE_SETTINGS, NO_FOLLOWS } from "./following.fixture";
import { block, type Follows } from "./follows";
import { addLine, approveLine, type NewLine, type CheerLine } from "./lines";
import { leagueCheers, parkedCheers, sendCheer, sponsorCheers, type CheerSend } from "./cheers";
import { refusal } from "../refusal.setup";

const GAMEWEEK = 4;

const rows: NewLine[] = [
  { id: "c1", kind: "cheer", text: "{points} POINTS! 화이팅!", trigger: "any", weight: 1 },
  { id: "p1", kind: "jeer", text: "THIS TRUCK WAS FUNDED BY YOUR -{hits}.", trigger: "took_hits", weight: 1 },
  { id: "s1", kind: "sponsor", text: "TOP OF {league}. {points} PTS.", trigger: "top_of_league", weight: 1, sponsor: "갱 치킨 Gank Chicken" },
];
const lines: CheerLine[] = rows.reduce<CheerLine[]>((all, row) => approveLine(addLine(all, row), row.id), []);

const minji: Receiver = {
  team: "Minji FC",
  week: {
    points: 58,
    band: "middle",
    hits: 0,
    transfers: 1,
    rankMove: 0,
    buffPlayed: false,
    globalAverage: 45,
    carry: null,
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
    const sent = sendCheer([], follows, cheer, lines, minji, LINE_SETTINGS);
    expect(sent).toEqual([{ kind: "cheer", from: "jun", to: "minji", gameweek: GAMEWEEK, lineId: "c1", text: "58 POINTS! 화이팅!" }]);
    expect(await refusal(() => sendCheer(sent, follows, cheer, lines, minji, LINE_SETTINGS))).toEqual({ rule: "alreadySent" });
    expect(sendCheer(sent, follows, { ...cheer, gameweek: GAMEWEEK + 1 }, lines, minji, LINE_SETTINGS)).toHaveLength(2);
  });

  test("never to someone not followed, blocked, or with a sponsor cheer", async () => {
    const back = { ...cheer, from: "minji", to: "jun" };
    expect(await refusal(() => sendCheer([], follows, back, lines, minji, LINE_SETTINGS))).toEqual({ rule: "notFollowing" });
    expect(await refusal(() => sendCheer([], block(follows, "minji", "jun"), cheer, lines, minji, LINE_SETTINGS))).toEqual({ rule: "notFollowing" });
    expect(await refusal(() => sendCheer([], follows, { ...cheer, kind: "sponsor", lineId: "s1" }, lines, minji, LINE_SETTINGS))).toEqual({ rule: "sponsorOnly" });
  });

  test("only with a line that fits the receiver's week", async () => {
    const jeer = { ...cheer, kind: "jeer" as const, lineId: "p1" };
    expect(await refusal(() => sendCheer([], follows, jeer, lines, minji, LINE_SETTINGS))).toEqual({ rule: "lineDoesNotFit", lineId: "p1" });
    const hit = { ...minji, week: { ...minji.week!, hits: 6 } };
    expect(sendCheer([], follows, jeer, lines, hit, LINE_SETTINGS)[0]?.text).toBe("THIS TRUCK WAS FUNDED BY YOUR -6.");
  });

  test("a cheer parks on the receiver's profile for the gameweek, with the sender's name", () => {
    const sent = sendCheer([], follows, cheer, lines, minji, LINE_SETTINGS);
    expect(parkedCheers(sent, "minji", GAMEWEEK).map((cheer) => cheer.from)).toEqual(["jun"]);
    expect(parkedCheers(sent, "minji", GAMEWEEK + 1)).toEqual([]);
    expect(parkedCheers(sent, "jun", GAMEWEEK)).toEqual([]);
  });

  test("a private league's top manager of the gameweek gets a sponsor cheer, on their profile and in the league", () => {
    const member = (entryId: string, lastWeek: number, points: number, transfers: number): LeagueMember => ({
      entryId,
      gameweeks: [entryWeek(GAMEWEEK - 1, lastWeek), entryWeek(GAMEWEEK, points, { transfers })],
      madeAt: 0,
    });
    // Sora leads the season, but Minji tops the gameweek; Jun ties her points with more transfers.
    const office = { id: "l1", name: "Office", startGameweek: 1, members: [member("sora", 90, 40, 0), member("minji", 10, 58, 0), member("jun", 10, 58, 2)] };
    const cheers = sponsorCheers([office], GAMEWEEK, lines, () => minji, LINE_SETTINGS, () => 0);
    expect(cheers).toEqual([
      {
        kind: "sponsor",
        from: "갱 치킨 Gank Chicken",
        to: "minji",
        gameweek: GAMEWEEK,
        lineId: "s1",
        text: "TOP OF Office. 58 PTS.",
        league: { id: "l1", name: "Office" },
      },
    ]);
    expect(parkedCheers(cheers, "minji", GAMEWEEK)).toEqual(cheers);
    expect(leagueCheers(cheers, "l1", GAMEWEEK)).toEqual(cheers);
  });

  // spec/14-following.md:58: "each private league's top manager of the gameweek gets one".
  test("two private leagues with one name each show only their own sponsor cheer (AC-118)", () => {
    const pub = (id: string, entryId: string) => ({ id, name: "Pub League", startGameweek: 1, members: [{ entryId, gameweeks: [entryWeek(GAMEWEEK, 58)], madeAt: 0 }] });
    const cheers = sponsorCheers([pub("l1", "minji"), pub("l2", "jun")], GAMEWEEK, lines, () => minji, LINE_SETTINGS, () => 0);
    expect(leagueCheers(cheers, "l1", GAMEWEEK).map((cheer) => cheer.to)).toEqual(["minji"]);
    expect(leagueCheers(cheers, "l2", GAMEWEEK).map((cheer) => cheer.to)).toEqual(["jun"]);
  });

  // spec/14-following.md:68: "A tie on the week's points goes through the table's tie-break, so one manager gets it".
  test("a tie on points and transfers goes through the tie-break: one cheer, to the team made first (AC-116)", () => {
    const tied = (entryId: string, madeAt: number) => ({ entryId, gameweeks: [entryWeek(GAMEWEEK, 58, { transfers: 1 })], madeAt });
    const pub = { id: "l1", name: "Pub League", startGameweek: 1, members: [tied("jun", 2), tied("minji", 1)] };
    expect(sponsorCheers([pub], GAMEWEEK, lines, () => minji, LINE_SETTINGS, () => 0).map((cheer) => cheer.to)).toEqual(["minji"]);
  });

  // spec/14-following.md:69: "None is sent before the league's first counted gameweek".
  test("none before the league's first counted gameweek; the first goes in it (AC-117)", () => {
    const member = { entryId: "minji", gameweeks: [entryWeek(GAMEWEEK, 58), entryWeek(GAMEWEEK + 2, 58)], madeAt: 0 };
    const pub = { id: "l1", name: "Pub League", startGameweek: GAMEWEEK + 2, members: [member] };
    expect(sponsorCheers([pub], GAMEWEEK, lines, () => minji, LINE_SETTINGS, () => 0)).toEqual([]);
    expect(sponsorCheers([pub], GAMEWEEK + 2, lines, () => minji, LINE_SETTINGS, () => 0)).toHaveLength(1);
  });
});

import { describe, expect, test } from "vitest";
import { SPEC_PLAYER_TABLE } from "../scoring/scoring.fixture";
import { DHOKLA, GEN, KIIN, LIVE_WINDOWS, LYON } from "./fixtures/live.fixture";
import { biggestMultikill, liveLengthSeconds, livePlayerStats, liveTeamStats, parseLiveWindow, PAUSED, readWindow, type LiveReading, type LiveWindow } from "./liveWindow";

const { start, beforeFirstBlood, firstBlood, at15, end } = LIVE_WINDOWS;
const GOLD_AT_MINUTES = SPEC_PLAYER_TABLE.goldLeadAt.atMinutes;
const foldAt = (goldAtMinutes: number, ...windows: LiveWindow[]) =>
  windows.reduce<LiveReading | null>((reading, window) => readWindow(reading, window, goldAtMinutes), null)!;
const fold = (...windows: LiveWindow[]) => foldAt(GOLD_AT_MINUTES, ...windows);
const SECOND = 1000;

describe("readWindow", () => {
  test("the game clock starts at the first frame with gold", () => {
    expect(fold(start).startedAt).toBe(Date.parse("2026-10-25T20:59:40.091Z"));
  });

  test("first blood goes to the killer only: Kiin, at 21:09:01", () => {
    const before = fold(start, beforeFirstBlood);
    expect(before.players.some((p) => p.firstBlood)).toBe(false);
    const after = fold(start, beforeFirstBlood, firstBlood);
    expect(after.players.filter((p) => p.firstBlood).map((p) => p.participantId)).toEqual([KIIN]);
  });

  test("gold lead at 15 is against the same role, and matches Oracle's Elixir for the tops (+1457)", () => {
    const reading = fold(start, beforeFirstBlood, firstBlood, at15);
    expect(livePlayerStats(reading, KIIN).goldLeadAt).toBe(1457);
    expect(livePlayerStats(reading, DHOKLA).goldLeadAt).toBe(-1457);
    expect(livePlayerStats(fold(start, firstBlood), KIIN).goldLeadAt).toBeNull();
  });

  test("the gold mark is the scoring table's, not a fixed 15:00", () => {
    const windows = [start, beforeFirstBlood, firstBlood, at15];
    expect(livePlayerStats(foldAt(20, ...windows), KIIN).goldLeadAt).toBeNull();
    const at9 = livePlayerStats(foldAt(9, ...windows), KIIN).goldLeadAt;
    expect(at9).not.toBeNull();
    expect(at9).not.toBe(1457);
  });

  test("a player with no same-role opponent shows 0 for gold lead, and an admin is told", () => {
    const noGenTop = structuredClone(start);
    noGenTop.gameMetadata.redTeamMetadata.participantMetadata.find((p) => p.participantId === KIIN)!.role = "mid";
    expect(fold(noGenTop).alerts).toEqual([
      "Live game 115660540726095042: LYON Dhokla (top) has no top on the other team, so his gold lead shows 0.",
    ]);
    expect(livePlayerStats(fold(noGenTop, firstBlood), DHOKLA).goldLeadAt).toBeNull();
    expect(livePlayerStats(fold(noGenTop, firstBlood, at15), DHOKLA).goldLeadAt).toBe(0);
    expect(fold(start, at15).alerts).toEqual([]);
  });

  test("the final window's kills, deaths and assists match Oracle's Elixir's for the game", () => {
    const reading = fold(start, beforeFirstBlood, firstBlood, at15, end);
    expect(reading.finished).toBe(true);
    expect(livePlayerStats(reading, KIIN)).toMatchObject({ role: "top", kills: 2, deaths: 1, assists: 1, firstBlood: true });
    expect(livePlayerStats(reading, DHOKLA)).toMatchObject({ role: "top", kills: 2, deaths: 3, assists: 2, firstBlood: false });
  });

  // spec/11-live-points.md, Live: Deathless is added when the game ends (Craig, 8 Dec 2026).
  test("a live reading is still being played until its last frame, so Deathless waits for it", () => {
    expect(livePlayerStats(fold(start, firstBlood), KIIN).playing).toBe(true);
    expect(livePlayerStats(fold(start, firstBlood, end), KIIN).playing).toBeUndefined();
  });

  test("solo kills and steals stay 0 live: they come with the final stats", () => {
    const reading = fold(start, firstBlood, end);
    expect(livePlayerStats(reading, KIIN)).toMatchObject({ soloKills: 0, steals: 0 });
  });

  test("the coach's live lines: towers, drakes and elders kept apart, barons", () => {
    const reading = fold(start, at15, end);
    expect(liveTeamStats(reading, LYON)).toMatchObject({ won: false, drakes: 3, barons: 2, elders: 0, opponent: { drakes: 2, barons: 0, elders: 0 } });
    expect(liveTeamStats(reading, GEN).drakes).toBe(2);
  });

  test("kills seen after a skipped stretch can't make a multikill", () => {
    const reading = fold(start, end);
    expect(reading.players.every((p) => livePlayerStats(reading, p.participantId).biggestMultikill === 0)).toBe(true);
  });

  test("a reading started mid-game credits no first blood or first tower: they wait for the final stats", () => {
    expect(fold(nextWindow((f) => (f.blueTeam.participants[0]!.kills = 1))).players.some((p) => p.firstBlood)).toBe(false);
    expect(fold(nextWindow((f) => (f.blueTeam.towers = 1))).teams.some((t) => t.firstTower)).toBe(false);
  });

  test("a reading started after a kill gives no first blood live: the final stats settle it (spec/05-scoring.md:37, SC-631)", () => {
    const midGame = nextWindow((f) => (f.blueTeam.participants[0]!.kills = 2));
    const nextKill = nextWindow((f) => (f.redTeam.participants[2]!.kills = 1), midGame);
    expect(fold(midGame, nextKill).players.some((p) => p.firstBlood)).toBe(false);
  });

  test("gold is read at 15:00 of game time: a 2-minute pause at 10:00 reads it 17 minutes in (spec/11-live-points.md:22, SC-630)", () => {
    const begun = fold(start).startedAt!;
    const minute = 60 * SECOND;
    const paused = windowAt(begun + 10 * minute, (f) => (f.gameState = PAUSED));
    const resumed = windowAt(begun + 12 * minute);
    const wallClock15 = windowAt(begun + 15 * minute);
    const gameClock15 = windowAt(begun + 17 * minute);
    expect(livePlayerStats(fold(start, paused, resumed, wallClock15), KIIN).goldLeadAt).toBeNull();
    const read = fold(start, paused, resumed, wallClock15, gameClock15);
    expect(livePlayerStats(read, KIIN).goldLeadAt).not.toBeNull();
    expect(read.pausedMs).toBe(2 * minute);
    // The clock Points, Series and the cards show is the game's too: 15:00 at the gold mark, not 17:00 (#1070).
    expect(liveLengthSeconds(read)).toBe((15 * minute) / SECOND);
    expect(liveLengthSeconds(fold(start, paused, resumed))).toBe((10 * minute) / SECOND);
    // A reading stored before pauses were kept counts none.
    expect(liveLengthSeconds({ ...read, pausedMs: undefined })).toBe((17 * minute) / SECOND);
  });

  test("a window already read changes nothing", () => {
    const once = fold(start, firstBlood);
    expect(readWindow(once, firstBlood, GOLD_AT_MINUTES)).toEqual(once);
  });
});

describe("biggestMultikill", () => {
  test("kills within 10 s of each other make a multikill; a penta may take 30 s after the quadra", () => {
    expect(biggestMultikill([0, 8 * SECOND])).toBe(2);
    expect(biggestMultikill([0, 11 * SECOND])).toBe(0);
    expect(biggestMultikill([0, 5, 10, 15].map((s) => s * SECOND))).toBe(4);
    expect(biggestMultikill([0, 5, 10, 15, 40].map((s) => s * SECOND))).toBe(5);
  });

  test("a kill with no known time breaks a run", () => {
    expect(biggestMultikill([0, null, 1000])).toBe(0);
  });
});

describe("the feed going down", () => {
  test("a changed shape throws, for an admin alert rather than a silent gap", () => {
    expect(() => parseLiveWindow({ frames: [] })).toThrow("Live feed window has an unexpected shape.");
  });

  test("a frame time that can't be read throws, rather than stalling the reading", () => {
    const broken = nextWindow((f) => (f.rfc460Timestamp = "not a time"));
    expect(() => parseLiveWindow(broken)).toThrow(`Live feed frame time "not a time" can't be read.`);
  });
});

type Frame = LiveWindow["frames"][number];

/** A one-frame window a second after `after`'s last frame (`start`'s by default): `change` edits a copy of that frame. */
function nextWindow(change: (frame: Frame) => void, after: LiveWindow = start): LiveWindow {
  const last = after.frames.at(-1)!;
  return windowAt(Date.parse(last.rfc460Timestamp) + SECOND, change, last);
}

/** A one-frame window at `at`: a copy of `frame` (`start`'s last by default) that `change` edits. */
function windowAt(at: number, change: (frame: Frame) => void = () => {}, frame: Frame = start.frames.at(-1)!): LiveWindow {
  const copy = structuredClone(frame);
  copy.rfc460Timestamp = new Date(at).toISOString();
  change(copy);
  return { ...start, frames: [copy] };
}

describe("two at once in one frame", () => {
  test("two players' first kills leave first blood to the final stats", () => {
    const both = nextWindow((f) => {
      f.blueTeam.participants[0]!.kills = 1;
      f.redTeam.participants[0]!.kills = 1;
    });
    expect(fold(start, both).players.some((p) => p.firstBlood)).toBe(false);
  });

  test("first tower goes to the one team that took it; both teams at once leave it to the final stats", () => {
    const blueTower = fold(start, nextWindow((f) => (f.blueTeam.towers = 1)));
    expect([liveTeamStats(blueTower, LYON).firstTower, liveTeamStats(blueTower, GEN).firstTower]).toEqual([true, false]);
    const bothTowers = fold(start, nextWindow((f) => {
      f.blueTeam.towers = 1;
      f.redTeam.towers = 1;
    }));
    expect([liveTeamStats(bothTowers, LYON).firstTower, liveTeamStats(bothTowers, GEN).firstTower]).toEqual([false, false]);
  });

  test("elders are kept apart from drakes", () => {
    const elder = fold(start, nextWindow((f) => (f.redTeam.dragons = ["ocean", "infernal", "elder"])));
    expect(liveTeamStats(elder, GEN)).toMatchObject({ drakes: 2, elders: 1, opponent: { drakes: 0, elders: 0 } });
  });
});

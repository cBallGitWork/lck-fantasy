// @vitest-environment node
// A game sits in the row of the role he played in it, not his listed role (spec/12, Series page; Craig, 8 Dec 2026).
import { describe, expect, test } from "vitest";
import { html } from "../../testing/render";
import { SERIES_VIEWS } from "./fixtures";
import { rowLines, StatsBoard } from "./StatsBoard";
import type { PlayedSeries, PlayerLine } from "./types";

const { series } = SERIES_VIEWS.final21;
const named = (name: string) => series.away.players.find((p) => p.name === name)!;

/** HLE's sheet with Zeka, listed mid, jungling game 2 while Kanavi, listed jungle, mids it. */
const swapped: PlayerLine[] = series.away.players.map((p) => {
  if (p.name === "Zeka") return { ...p, games: p.games.map((game, i) => (game && i === 1 ? { ...game, played: "jng" as const } : game)) };
  if (p.name === "Kanavi") return { ...p, games: p.games.map((game, i) => (game && i === 1 ? { ...game, played: "mid" as const } : game)) };
  return p;
});

describe("a role swap", () => {
  test("the jungle's row holds Kanavi's games 1 and 3 with his total, then Zeka's game 2 alone, with no total", () => {
    const [kanavi, zeka] = rowLines(swapped, "jng");
    expect(kanavi).toMatchObject({ name: "Kanavi", total: named("Kanavi").total });
    expect(kanavi!.games.map((game) => game?.champion ?? null)).toEqual(["Xin Zhao", null, "Maokai"]);
    expect(zeka).toMatchObject({ name: "Zeka", total: undefined });
    expect(zeka!.games.map((game) => game?.champion ?? null)).toEqual([null, "Ahri", null]);
  });

  test("the mid's row holds Zeka's game 1 with his total, then Kanavi's game 2; the sub Kael keeps game 3", () => {
    const lines = rowLines(swapped, "mid");
    expect(lines.map((p) => [p.name, p.games.map((game) => game?.champion ?? null), p.total])).toEqual([
      ["Zeka", ["Taliyah", null, null], named("Zeka").total],
      ["Kael", [null, null, "Azir"], named("Kael").total],
      ["Kanavi", [null, "Viego", null], undefined],
    ]);
  });

  test("with no swap, each row is the role's listed players as they are", () => {
    expect(rowLines(series.away.players, "mid")).toEqual(series.away.players.filter((p) => p.role === "mid"));
  });

  test("Player stats draws each swapped player in both rows", () => {
    const board = html(<StatsBoard series={{ ...series, away: { ...series.away, players: swapped } } satisfies PlayedSeries} live={false} />);
    expect(board.match(/>Zeka</g)).toHaveLength(2);
    expect(board.match(/>Kanavi</g)).toHaveLength(2);
  });
});

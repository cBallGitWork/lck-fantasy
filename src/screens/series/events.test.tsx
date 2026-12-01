// @vitest-environment node
import { describe, expect, test } from "vitest";
import { MANAGER } from "../../fixtures/week3";
import { html } from "../../testing/render";
import { eventsOf } from "./eventRows";
import { SERIES_VIEWS } from "./fixtures";
import { eventRows } from "./pageText";
import { SeriesFinal } from "./SeriesPage";
import type { PlayedSeries } from "./types";
import { EVENT_WORD } from "./words";

const account = MANAGER.team;

describe("UI-606: Events counts names across games, and names a coach's games (spec/12-pages.md:98-103)", () => {
  const base = SERIES_VIEWS.final.series;
  // Faker with two solo kills, in game 1 and game 2; kkOma's first tower in both games.
  const faker = base.home.players.find((p) => p.name === "Faker")!;
  const twoSolos: PlayedSeries = {
    ...base,
    home: {
      ...base.home,
      players: base.home.players.map((p) => (p === faker ? { ...p, games: p.games.map((g) => g && { ...g, lines: [...g.lines.filter((l) => l !== "solo"), "solo"] }) } : p)),
    },
  };
  const out = html(<SeriesFinal series={twoSolos} account={account} />);

  test("'Faker (2)' under Solo kills", () => {
    expect(eventRows(out).find(([, word]) => word === EVENT_WORD.solo)).toEqual(["Faker (2)", "Solo kills", "—"]);
  });

  test("'kkOma Game 1 Game 2' on First tower", () => {
    expect(eventRows(out).find(([, word]) => word === EVENT_WORD.firstTower)?.[0]).toBe("kkOmaGame 1Game 2");
  });

  test("two solo kills in one game count two", () => {
    const one: PlayedSeries = {
      ...base,
      home: { ...base.home, players: base.home.players.map((p) => (p === faker ? { ...p, games: [{ ...p.games[0]!, lines: ["solo", "solo"] }, { ...p.games[1]!, lines: [] }] } : p)) },
    };
    const solo = eventsOf(one, false).find((row) => row.event === "solo");
    expect(solo?.kind === "player" && solo.home.map((e) => [e.person.name, e.count])).toEqual([["Faker", 2]]);
  });
});


// @vitest-environment node
// An LEC player's nationality flag (spec/16, Flags): by his name in the player list (Transfers' and Pick your squad's),
// Stats' table and his card, in the LEC alone; a coach and an LCK player have none.
import { expect, test } from "vitest";
import { html, noop } from "../testing/render";
import { PlayerTable, type ListFacts } from "../rift";
import { NO_FILTERS } from "./transfers/list";
import { CARD_FROM_PICK_TEAM } from "./player-card/fixtures";
import { PlayerCard } from "./player-card/PlayerCard";
import { PlayerCardPage } from "./player-card";
import { SAMPLE_MANAGER } from "../fixtures/week3";
import { SEASON_PLAYERS, SPANS, STATS_DUE, CAPTAINS_WEEK3 } from "./stats/fixtures";
import { START_VIEW } from "./stats/stats";
import { StatsPage } from "./stats/StatsPage";

const DENMARK = /class="flag [^"]*" role="img" aria-label="Denmark" title="Denmark"/g;
const ANY_FLAG = /class="flag[ "]/g;

const facts = (name: string, role: ListFacts["role"], nationality?: string): ListFacts => ({
  key: name,
  name,
  team: "T1",
  role,
  priceWon: 10_000_000,
  points: null,
  ownedPct: null,
  ...(nationality !== undefined && { nationality }),
});

const list = (rows: ListFacts[]) =>
  html(
    <PlayerTable<ListFacts>
      id="list"
      title="Players"
      week="Week 1"
      rows={rows}
      factsOf={(row) => row}
      series={{}}
      teams={[]}
      filters={NO_FILTERS}
      onFilters={noop}
      addWord="Buy"
      onAdd={noop}
      yours={{ has: () => false, word: "Sell", onRemove: noop }}
      opener={(_, className, inside) => <span className={className}>{inside}</span>}
      warnings={() => ({})}
    />,
  );

test("in the LEC the list leads Caps's row with Denmark's flag, and a coach keeps the flags' gap with none", () => {
  const markup = list([facts("Caps", "mid", "Denmark"), facts("Dylan Falco", "coach")]);
  expect(markup.match(DENMARK)).toHaveLength(1);
  expect(markup.match(ANY_FLAG)).toHaveLength(1);
  expect(markup).toMatch(/<span class="player-table__named"><span class="player-table__flag"><\/span><span class="player-name/);
});

test("an LCK list has no flag and no gap: Faker's row starts at his name", () => {
  const markup = list([facts("Faker", "mid"), facts("kkOma", "coach")]);
  expect(markup).not.toMatch(ANY_FLAG);
  expect(markup).not.toContain("player-table__flag");
});

const stats = (rows: typeof SEASON_PLAYERS) =>
  html(<StatsPage account={SAMPLE_MANAGER.team} view={START_VIEW} rows={rows} spans={SPANS} due={STATS_DUE} captains={CAPTAINS_WEEK3} onChange={noop} />);

test("Stats' table shows Caps's flag between his shirt and his name, and none for Faker", () => {
  const [first, ...rest] = SEASON_PLAYERS;
  const markup = stats([{ ...first!, id: "caps", name: "Caps", nationality: "Denmark" }, ...rest]);
  expect(markup.match(DENMARK)).toHaveLength(1);
  expect(markup).toMatch(/<span class="shirt-tile [^>]*><span class="shirt-tile__shirt"><svg.*?<\/svg><img[^>]*><\/span><\/span><span class="flag stats__flag" role="img" aria-label="Denmark"[^>]*>(?:<[^>]*>)*<span class="player-name"/);
  expect(stats(SEASON_PLAYERS)).not.toMatch(ANY_FLAG);
});

const card = (data: typeof CARD_FROM_PICK_TEAM) => html(<PlayerCard card={data} compare={{ to: "/stats" }} initialTab="History" />);

test("his card shows Caps's flag after his name, and none for Faker", () => {
  const caps = card({ ...CARD_FROM_PICK_TEAM, name: "Caps", nationality: "Denmark" });
  expect(caps.match(DENMARK)).toHaveLength(1);
  expect(caps).toMatch(/<span class="short-card__handle">Caps<\/span>(?:(?!<\/h1>).)*class="flag short-card__flag"/s);
  expect(card(CARD_FROM_PICK_TEAM)).not.toMatch(ANY_FLAG);
});

const sheet = (data: typeof CARD_FROM_PICK_TEAM) => html(<PlayerCardPage card={data} openedFrom="points" />);

test("on a phone the sheet's pinned top row, which carries his name, carries Caps's flag too; Faker's none", () => {
  const caps = sheet({ ...CARD_FROM_PICK_TEAM, name: "Caps", nationality: "Denmark" });
  expect(caps).toMatch(/<span class="modal__name">(?:(?!<\/span><\/div>).)*class="flag short-card__flag" role="img" aria-label="Denmark"/s);
  expect(caps.match(DENMARK)).toHaveLength(2);
  expect(sheet(CARD_FROM_PICK_TEAM)).not.toMatch(ANY_FLAG);
});

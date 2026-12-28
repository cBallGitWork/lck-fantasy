// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { compareGo, PATHS } from "../paths";
import { CHOVY, SEARCH_ROWS } from "../screens/compare/fixtures";
import { PickSecond } from "../screens/compare/PickSecond";
import { html, htmlAt, noop, plain } from "../testing/render";
import { PlayerCard } from "../screens/player-card/PlayerCard";
import { playerCardOf } from "../screens/player-card/server";
import { FAKER, reads, STATS } from "../server/card.fixture";
import { RiftBenchRow } from "../rift";
import { BenchRow, BirthdayBanner, Cake, PlayerName, RowPlayer, ShortCard, StarterSlot, WarningBar } from ".";
import { birthdayBanner, WORDS } from "./words";

// Faker's birthday in the gameweek now: the season's data has nobody's in its Week 3.
vi.mock("../../shared/birthday", () => ({ hasBirthday: (handle: string) => handle.toLowerCase() === "faker" }));

const CAKE = `aria-label="${WORDS.birthday}"`;
/** Each cake's name: the text just before it, past the tags it closes (Series' name is a link's). */
const caked = (markup: string) => [...markup.matchAll(new RegExp(`([\\w]+)(?:</[a-z]+>)*\\s*(?:<!-- -->)?\\s*<span role="img" ${CAKE}`, "g"))].map((m) => m[1]);

test.each([
  ["Stats", PATHS.stats],
  ["the LCK hub's Teams", `${PATHS.hub}?tab=Teams&team=T1`],
  ["Pick Team", PATHS.pickTeam],
  ["Transfers", PATHS.transfers],
  ["Points", PATHS.points],
  ["Compare", "/compare/faker"],
  ["his card", "/player/faker"],
  ["Series", "/series/w3-sat-2"],
])("in his birthday's week a cake shows by his name on %s, by nobody else's (spec/13-korean-touches.md:53-54; UI-348)", async (_, path) => {
  const out = await htmlAt(path);
  expect(out).toContain(CAKE);
  expect(new Set(caked(out))).toEqual(new Set(["Faker"]));
});

test("his card carries the birthday band; another's doesn't (spec/13-korean-touches.md:53-54; UI-348)", async () => {
  expect(plain(await htmlAt("/player/faker"))).toContain(birthdayBanner("Faker"));
  // Every card is the pictures' Faker until the backend feeds it, so another's is drawn alone.
  expect(html(<BirthdayBanner name="Chovy" />)).toBe("");
  expect(html(<Cake name="Chovy" />)).toBe("");
});

test("his row in Compare's list carries the cake too (spec/13-korean-touches.md:53-54)", () => {
  expect(new Set(caked(html(<PickSecond first={CHOVY} rows={SEARCH_ROWS} canPick={() => true} onPick={noop} />)))).toEqual(new Set(["Faker"]));
});

describe("a player renamed since his birthday was filed (spec/11-live-points.md:65-66; #1078)", () => {
  const who = { team: "T1", id: "faker", name: "Fakerino" };

  test.each([
    ["a line", <PlayerName {...who} />],
    ["a row", <RowPlayer {...who} />],
    ["a lineup slot", <StarterSlot {...who} icon={null} role="Mid" />],
    ["a bench row", <BenchRow {...who} order={1} icon={null} role="Mid" />],
    ["the Rift's bench", <RiftBenchRow {...who} order={1} role="mid" onTap={noop} />],
    ["the warning", <WarningBar {...who} news={{ flag: "Not starting", note: "Wed" }} go={{ to: PATHS.pickTeam }} />],
    ["the short card", <ShortCard {...who} role="Mid" price="₩18.5m" rows={[]} last={{ label: "Last 3 series", series: [] }}>{null}</ShortCard>],
  ])("has the cake by his new name on %s", (_, part) => {
    expect(caked(html(part))).toEqual(["Fakerino"]);
  });

  test("has the cake and the banner on his card, both by his new name; another's id gives neither", () => {
    const renamed = { ...FAKER, name: "Fakerino" };
    const stats = { ...STATS, picks: STATS.picks.map((pick) => (pick === FAKER ? renamed : pick)) };
    const card = html(<PlayerCard card={playerCardOf(reads({ stats, pick: renamed }))} compare={compareGo("faker")} initialTab="This week" />);
    expect(plain(card)).toContain(birthdayBanner("Fakerino"));
    expect(caked(card)).toEqual(["Fakerino"]);
    expect(html(<BirthdayBanner id="chovy" name="ChovyNew" />)).toBe("");
  });
});

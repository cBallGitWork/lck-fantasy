// @vitest-environment node
import { expect, test, vi } from "vitest";
import { PATHS } from "../paths";
import { CHOVY, SEARCH_ROWS } from "../screens/compare/fixtures";
import { PickSecond } from "../screens/compare/PickSecond";
import { LineupCard } from "../rift";
import { html, htmlAt, noop, plain } from "../testing/render";
import { BirthdayBanner, Cake } from ".";
import { birthdayBanner, WORDS } from "./words";

// Faker's birthday in the gameweek now: the season's data has nobody's in its Week 3.
vi.mock("../../shared/birthday", () => ({ hasBirthday: (name: string) => name === "Faker" }));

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

test("his card in Card view, which Home's lineup shares, and his row in Compare's list carry the cake too (spec/13-korean-touches.md:53-54)", () => {
  expect(caked(html(<LineupCard slot="mid" name="Faker" team="T1" />))).toEqual(["Faker"]);
  expect(html(<LineupCard slot="mid" name="Chovy" team="GEN" />)).not.toContain(CAKE);
  expect(new Set(caked(html(<PickSecond first={CHOVY} rows={SEARCH_ROWS} canPick={() => true} onPick={noop} />)))).toEqual(new Set(["Faker"]));
});

// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { compareGo, PATHS } from "../paths";
import { CHOVY, SEARCH_ROWS } from "../screens/compare/fixtures";
import { PickSecond } from "../screens/compare/PickSecond";
import { html, htmlAt, noop, plain } from "../testing/render";
import { PlayerCard } from "../screens/player-card/PlayerCard";
import { playerCardOf } from "../screens/player-card/server";
import { FAKER, reads, STATS } from "../server/card.fixture";
import { HeldRow, RiftBenchRow, SoldRow } from "../rift";
import { COUNTRIES } from "../../shared/countries";
import { Teams } from "../screens/lck-hub/TeamsTab";
import { MADE_UP } from "../screens/pick-team-signed-out";
import { PART_SQUAD, PLAYERS as GUEST_PLAYERS } from "../screens/pick-team-signed-out/fixtures";
import { FrontDoor } from "../screens/pick-team-signed-out/FrontDoor";
import { Name } from "../screens/series/Board";
import { confirmTransfers } from "../screens/transfers/confirm";
import { Confirmed, MoveLine } from "../screens/transfers/Confirmed";
import { ConfirmSheet } from "../screens/transfers/ConfirmSheet";
import { PICTURE_PLAN, RULES, SQUAD, TRANSFERS_PICTURE } from "../screens/transfers/fixtures";
import { holdersOf, lineupIds } from "../screens/transfers/lineup";
import { PhoneSquad } from "../screens/transfers/PhoneSquad";
import { EMPTY_PLAN, type Plan } from "../screens/transfers/plan";
import { TransfersPage } from "../screens/transfers/TransfersPage";
import { BenchRow, BirthdayBanner, Cake, EmptySlot, PlayerName, RowPlayer, ShortCard, StarterSlot, WarningBar } from ".";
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
    ["a bench row", <BenchRow {...who} order={1} icon={null} role="Mid" series={[]} />],
    ["the Rift's bench", <RiftBenchRow {...who} order={1} role="mid" series={[]} onTap={noop} />],
    ["the warning", <WarningBar {...who} news={{ flag: "Not starting", note: "Wed" }} go={{ to: PATHS.pickTeam }} />],
    ["the short card", <ShortCard {...who} role="Mid" price="₩18.5m" rows={[]} last={{ label: "Last 3 series", series: [] }}>{null}</ShortCard>],
  ])("has the cake by his new name on %s", (_, part) => {
    expect(caked(html(part))).toEqual(["Fakerino"]);
  });

  test.each([
    ["the squad's row", <HeldRow slot="mid" player={{ ...who, role: "mid", priceWon: 0 }} points={null} series={[]} removeLabel="" onRemove={noop} />],
    ["the squad's sold row", <SoldRow slot="mid" player={{ ...who, role: "mid" }} chip="" inPlay={false} fillLabel="" onFill={noop} back="" backLabel="" onBack={noop} />],
    ["a sold slot", <EmptySlot role="Mid" takes="Mid" sold={{ ...who, backLabel: "", onBack: noop, fillLabel: "", tag: "", back: "" }} />],
    ["a transfer's line", <MoveLine out={who} into={{ ...who, id: "chovy", name: "ChovyNew" }} />],
    ["the LCK hub's roster", <Teams chosen="T1" teams={[{ team: "T1", lck: { name: "T1", league: "LCK", members: [{ ...who, role: "mid" }] } }]} />],
    ["Series' board", <Name person={who} team="T1" />],
  ])("has the cake by his new name on %s", (_, part) => {
    expect(caked(html(part))).toEqual(["Fakerino"]);
  });

  describe("on Transfers", () => {
    const renamed = <P extends { id: string; name: string }>(p: P): P => (p.id === "faker" ? { ...p, name: "Fakerino" } : p);
    const squad = SQUAD.map(renamed);
    const players = TRANSFERS_PICTURE.players.map(renamed);
    const sold: Plan = { sold: { mid: null }, replacing: "mid" };
    const page = (plan: Plan) => html(<TransfersPage {...TRANSFERS_PICTURE} squad={squad} players={players} confirms={[]} initialPlan={plan} />);
    const phone = (plan: Plan) =>
      html(<PhoneSquad title="" week="" holders={holdersOf(squad, plan)} fixtures={{}} tapped={null} isNew={() => false} onShow={noop} onSell={noop} onFill={noop} onBack={noop} cardOf={() => null} inPlay={null} warned={null} outName={() => ""} needsOf={() => undefined} />);

    test.each([
      ["his row", page(EMPTY_PLAN)],
      ["his sold row and the list's Replacing", page(sold)],
      ["his slot on a phone", phone(EMPTY_PLAN)],
      ["his sold slot on a phone", phone(sold)],
    ])("has the cake by his new name on %s", (_, out) => {
      expect(caked(out).length).toBeGreaterThan(0);
      expect(new Set(caked(out))).toEqual(new Set(["Fakerino"]));
    });

    test("has it in a confirm's line, as one is made and in the confirm sheet", () => {
      const faker = squad.find((p) => p.id === "faker")!;
      const after = confirmTransfers(squad, players, RULES, [{ out: "faker", in: "chovy" }], lineupIds(squad, PICTURE_PLAN));
      const sheet = <ConfirmSheet captains={[]} transfers={[{ out: faker, in: players.find((p) => p.id === "chovy")! }]} figures={{ hit: 0, extra: 0, free: { from: 1, to: 0 }, bankFrom: null, bankTo: null }} week="" deadline={{ local: "" }} onBack={noop} onConfirm={noop} />;
      for (const out of [html(<Confirmed confirms={[{ id: "1", at: "", local: "", moves: after.moves, hit: 0 }]} hitPoints={4} open onOpen={noop} onUndo={noop} />), html(sheet)]) {
        expect(caked(out)).toEqual(["Fakerino"]);
      }
    });
  });

  test("has the cake by his new name in the front door's squad and on his row in its list", () => {
    const players = GUEST_PLAYERS.map((p) => (p.name === "Faker" ? { ...p, id: "Faker", name: "Fakerino" } : p));
    const out = html(<FrontDoor {...MADE_UP} players={players} countries={COUNTRIES} country="United Kingdom" initialSquad={PART_SQUAD} />);
    expect(caked(out)).toEqual(["Fakerino", "Fakerino"]);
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

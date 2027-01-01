// @vitest-environment node
// Help on the edges of the usual week: points that wait for the final stats, a mid-split joiner,
// a team with no series, and the country's own lock (#1223).
import { describe, expect, test } from "vitest";
import { REGION } from "../../../shared/region";
import { NOW } from "../../fixtures/week3";
import { TAG_WORD } from "../../parts";
import { expectInOrder, html, plain } from "../../testing/render";
import { type HelpData } from "./facts";
import { HelpPage } from "./HelpPage";
import { HELP_DATA } from "./index";

const DATA: HelpData = { ...HELP_DATA, zone: "UTC", now: Date.parse(NOW) };
const page = (hash: string) => plain(html(<HelpPage hash={hash} data={DATA} />));

describe("Help beyond the usual week (#1223)", () => {
  test("points are final 3 hours after a series or once the final stats are in, and read Not final until then (spec/11, Final)", () => {
    const late = `or once the final stats are in, which can be the next day. Until then they read ${TAG_WORD.notFinal}`;
    expectInOrder(page("weeks"), ["final about 3 hours after each series ends", late]);
    expectInOrder(page("live"), [`After the series, points read ${TAG_WORD.notFinal} until the full stats are in. That takes about 3 hours, sometimes until the next day. League tables move then.`]);
  });

  test("a mid-split joiner's transfers are free until their first deadline, then 1 (spec/09, Joining late)", () => {
    expectInOrder(page("late"), ["Joining late", "Free and unlimited until your first deadline, then 1 free transfer the week after"]);
  });

  test("a late joiner is Unranked until their own first week is final (spec/08, Ranks)", () => {
    const ranks = page("ranks");
    expect(ranks).toContain("You're Unranked until your first week is final.");
    expect(ranks).not.toContain("Everyone is Unranked");
  });

  test("a team can have no series outside the playoffs, and best of 5 isn't tied to the playoffs (spec/10, Super Week)", () => {
    const weeks = page("weeks");
    expect(weeks).toContain("best of 3 or best of 5 games.");
    expect(weeks).toContain("Some weeks a team plays no series, and not only in the playoffs.");
    expect(weeks).not.toContain("or best of 5 in the playoffs");
    expect(weeks).not.toContain("In the playoffs, a team might play no series");
    expect(page("glossary")).toContain("Most teams play one or two series in it, some none,");
  });

  test("the country locks at the first deadline in either region, apart from the favourite team (spec/16, One account, two regions)", () => {
    const out = page("leagues");
    expectInOrder(out, [`You can change your favourite team until your first ${REGION.name} deadline.`, "Your country locks at your first deadline in either league."]);
    expect(out).not.toContain("favourite team or country");
  });

  test("a coach scores nothing for no series, as a forfeit still scores him; a live feed that drops comes back (spec/05, The coach; spec/11)", () => {
    expect(page("auto-subs")).toContain("Nobody comes on for a coach. No series, no points.");
    expect(page("live")).toContain("If the live feed goes down, live points stop until it's back. You still get your final points.");
  });
});

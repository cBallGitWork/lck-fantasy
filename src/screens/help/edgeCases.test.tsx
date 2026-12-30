// @vitest-environment node
// Help on the edges of the usual week: points that wait for the final stats, a mid-split joiner,
// a team with no series, and the country's own lock (#1223).
import { describe, expect, test } from "vitest";
import { REGION } from "../../../shared/region";
import { TAG_WORD } from "../../parts";
import { expectInOrder, html, plain } from "../../testing/render";
import { type HelpData } from "./facts";
import { HelpPage } from "./HelpPage";
import { HELP_DATA } from "./index";

const DATA: HelpData = { ...HELP_DATA, zone: "UTC" };
const page = (hash: string) => plain(html(<HelpPage hash={hash} data={DATA} />));

describe("Help beyond the usual week (#1223)", () => {
  test("points are final 3 hours after a series or once the final stats are in, and read Not final until then (spec/11, Final)", () => {
    const late = `or once the final stats are in, which can be the next day. Until then they read ${TAG_WORD.notFinal}`;
    expectInOrder(page("weeks"), ["final about 3 hours after each series ends", late]);
    expectInOrder(page("live"), ["final about 3 hours after it ends", late, "The league tables move once they're final."]);
  });

  test("a mid-split joiner's transfers are free until their first deadline, then 1 (spec/09, Joining late)", () => {
    expectInOrder(page("transfers"), ["Before a split starts", "Joining mid-split", "Free and unlimited until your first deadline, then 1 free transfer the week after", "Its second week"]);
  });

  test("a late joiner is Unranked until their own first week is final (spec/08, Ranks)", () => {
    const ranks = page("ranks");
    expect(ranks).toContain("You're Unranked until your own first week's points are final, so a late joiner stays Unranked until their first week is.");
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
    expectInOrder(out, [`You can change your favourite team until your ${REGION.name} team's first deadline.`, "Your country is one for both regions, and locks at your first deadline in either."]);
    expect(out).not.toContain("favourite team or country");
  });
});

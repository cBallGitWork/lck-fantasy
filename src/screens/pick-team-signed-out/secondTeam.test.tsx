// @vitest-environment node
// The short window (spec/16, One account, two regions; docs/design/approved/sign-up/): a manager with a
// team in another region names this region's team and picks its favourite, and nothing else.
import { describe, expect, test } from "vitest";
import { COUNTRIES } from "../../../shared/countries";
import { expectInOrder, html, noop, plain } from "../../testing/render";
import { FrontDoor, type FrontDoorProps } from "./FrontDoor";
import { MADE_UP } from "./index";
import { PLAYERS, RULES } from "./fixtures";
import { autoFilled, EMPTY_SQUAD } from "./pick";
import { answerBlock, SecondTeamSheet, teamOption, type SignUpAnswers } from "./SignUp";
import { WORDS, yourRegionTeam } from "./words";

const TEAMS = [teamOption("g2", "G2"), teamOption("fnc", "FNC"), teamOption("bds", "BDS")];
const ANSWERS: SignUpAnswers = { teamName: "", favouriteTeam: null, country: "", ticked: false };
const sheet = (answers: Partial<SignUpAnswers> = {}) =>
  html(<SecondTeamSheet region="LEC" answers={{ ...ANSWERS, ...answers }} onChange={noop} teams={TEAMS} nameMax={20} deadline={{ local: "Sat 4:45pm" }} onSave={noop} onClose={noop} />);

describe("the short sheet asks only for a team name and a favourite team (spec/16)", () => {
  test("titled for its region, it has the name with its counter, the favourite team and the lock line, and no country or tick", () => {
    const out = plain(sheet({ teamName: "Baron Steal EU" }));
    expectInOrder(out, [yourRegionTeam("LEC"), WORDS.teamName, "14/20", WORDS.favouriteTeam, WORDS.lockAfterFirst, "Sat 4:45pm", "Back", WORDS.save]);
    expect(out).not.toContain(WORDS.country);
    expect(out).not.toContain(WORDS.tickStart);
    expect(out).not.toMatch(/\d of 2/);
  });

  test("the lock line names only the favourite team, as the name can change in Settings (spec/09, Settings; #1223)", () => {
    const out = plain(sheet());
    expect(out).toContain("You can't change your favourite team after your first deadline, Sat 4:45pm.");
    expect(out).not.toContain("change these");
  });

  test("the favourite team has no default, and its teams stand in the order of their codes, as in Settings", () => {
    const markup = sheet();
    expect(markup).not.toContain('aria-pressed="true"');
    const names = [...markup.matchAll(/aria-pressed="false" aria-label="([^"]+)"/g)].map(([, name]) => name);
    expect(names).toEqual([...TEAMS].sort((a, b) => a.code.localeCompare(b.code)).map((team) => team.label));
  });

  test("Save team is off, saying why, until both are filled", () => {
    expect(answerBlock({ teamName: " ", favouriteTeam: "g2" })).toBe(WORDS.nameYourTeam);
    expect(answerBlock({ teamName: "Baron Steal EU", favouriteTeam: null })).toBe(WORDS.pickFavourite);
    expect(answerBlock({ teamName: "Baron Steal EU", favouriteTeam: "g2" })).toBeUndefined();
    expect(sheet({ teamName: "Baron Steal EU" })).toMatch(new RegExp(`${WORDS.pickFavourite}.*disabled=""`));
    expect(sheet({ teamName: "Baron Steal EU", favouriteTeam: "g2" })).not.toContain('disabled=""');
  });
});

describe("on the front door", () => {
  const props: FrontDoorProps = { ...MADE_UP, countries: COUNTRIES, country: "United Kingdom", initialSquad: EMPTY_SQUAD };
  const secondTeam = { region: "LEC", onSave: async () => ({ saved: true }) as const };

  test("a manager with a team in another region gets the short sheet, never the sign-up's steps", () => {
    const out = plain(html(<FrontDoor {...props} secondTeam={secondTeam} initialStep="second" />));
    expect(out).toContain(yourRegionTeam("LEC"));
    expect(out).not.toContain(WORDS.tickStart);
  });

  test("back signed in from Save team's sign-in, it opens the short sheet, not step 2", () => {
    const full = autoFilled(EMPTY_SQUAD, PLAYERS, RULES, () => 0.5);
    const signingUp = (more: Partial<FrontDoorProps>) => plain(html(<FrontDoor {...props} initialSquad={full} signingUp {...more} />));
    expect(signingUp({ secondTeam })).toContain(yourRegionTeam("LEC"));
    expect(signingUp({})).toContain(WORDS.tickStart);
  });
});

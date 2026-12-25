import { describe, expect, test } from "vitest";
import draftLines from "../../data/cheer-lines.json";
import { addLine, approveLine, lineProblems, placeholdersIn, type CheerLine, type NewLine } from "./lines";
import { refusal } from "../refusal.setup";

const draft = draftLines as NewLine[];

const cheer: NewLine = { id: "x01", kind: "cheer", text: "{player} IN YOUR SQUAD.", trigger: "any", weight: 1 };

describe("cheer lines (spec/14, Lines)", () => {
  test("every draft line can be added, and waits for its yes", () => {
    const lines = draft.reduce(addLine, [] as CheerLine[]);
    expect(lines).toHaveLength(draft.length);
    expect(lines.every((line) => !line.approved)).toBe(true);
  });

  test("every draft jeer row passes the no-player check", () => {
    const jeers = draft.filter((row) => row.kind === "jeer");
    expect(jeers.length).toBeGreaterThan(0);
    for (const row of jeers) expect(lineProblems([], row)).toEqual([]);
  });

  test("a jeer line naming a player is refused; a cheer line may", async () => {
    for (const placeholder of ["player", "captain"]) {
      const jeer = { ...cheer, kind: "jeer" as const, text: `EXPLAIN {${placeholder}}.` };
      expect(await refusal(() => addLine([], jeer))).toEqual({ rule: "jeerNamesPlayer", placeholder });
    }
    expect(addLine([], cheer)).toEqual([{ ...cheer, approved: false }]);
  });

  test("a line shows only once approved", async () => {
    const lines = approveLine(addLine([], cheer), "x01");
    expect(lines[0]?.approved).toBe(true);
    expect(await refusal(() => approveLine(lines, "nope"))).toEqual({ rule: "noLine", id: "nope" });
  });

  test("a broken line is refused, never added silently", () => {
    expect(lineProblems([{ ...cheer, approved: false }], { ...cheer, text: "{nope}", weight: 0 })).toEqual([
      { rule: "duplicateId", id: "x01" },
      { rule: "badWeight", weight: 0 },
      { rule: "unknownPlaceholder", placeholder: "nope" },
    ]);
  });

  test("placeholders are read from the text", () => {
    expect(placeholdersIn("{team} TOPS {league}.")).toEqual(["team", "league"]);
  });
});

// @vitest-environment node
import { describe, expect, test } from "vitest";
import { expectInOrder, html, plain } from "../../testing/render";
import { MANAGER_EMAILS_SENT } from "../settings/settings";
import { LegalScreen } from "./index";
import { blocks, runs } from "./legal";

describe("Privacy and Terms, docs/legal/'s text as a plain page", () => {
  test("Privacy shows its text below the file's note, bold heads and lists kept", () => {
    const out = html(<LegalScreen page="privacy" />);
    expect(out).toContain('data-screen="legal"');
    expect(out).not.toContain("A first draft for the beta");
    expectInOrder(out, ["Privacy", "<b>Who we are.</b> Flol is a free fantasy game", "<li>Convex: our database and sign-in.</li>", "Last updated: [date]."]);
  });

  test("Privacy says no email is sent while none is, and sends nobody to Settings for it (fireteam, F64)", () => {
    expect(MANAGER_EMAILS_SENT).toBe(false);
    const out = plain(html(<LegalScreen page="privacy" />));
    expect(out).toContain("We don't send you emails.");
    expect(out).not.toMatch(/turn (them )?on/);
    // The admin's alerts are emailed (spec/11), so who sends them is still named.
    expect(out).toContain("Resend: emails us when something on Flol breaks.");
  });

  test("both name the two leagues, the LCK and the LEC (#1018)", () => {
    expect(html(<LegalScreen page="privacy" />)).toContain("Flol is a free fantasy game for the LCK and the LEC,");
    expect(html(<LegalScreen page="terms" />)).toContain("Flol is a free fantasy game for the LCK and the LEC.");
  });

  test("Terms name January's two closed tests, cleared before spring, and a series' points can wait for the final stats (spec/10; spec/11, Final; #1223)", () => {
    const out = plain(html(<LegalScreen page="terms" />));
    expect(out).toContain("January 2027's two closed tests, the LEC's Winter split and the LCK Cup, are tests. Their teams, leagues and ranks are cleared before the spring launch.");
    expect(out).not.toContain("Split 1 of 2027 is a test");
    expect(out).toContain("final about three hours after it ends, or once the final stats are in, which can be the next day.");
  });

  test("Terms links its Privacy page", () => {
    const out = html(<LegalScreen page="terms" />);
    expectInOrder(out, ["Terms", "<b>The game.</b>", 'href="/privacy"', ">Privacy</a> page says"]);
  });
});

describe("reading the markdown", () => {
  test("a line's bold, its links to the other page, and any other link as words", () => {
    expect(runs("**Age.** Read [Terms](terms.md) or [this](other.md).")).toEqual([
      { text: "Age.", bold: true },
      { text: " Read " },
      { text: "Terms", page: "terms" },
      { text: " or " },
      { text: "this" },
      { text: "." },
    ]);
  });

  test("text starts below ---, wrapped lines join, a list's items split", () => {
    const md = "# T\n\nNote.\n\n---\n\nOne\n  two.\n\n- A\n  b.\n- C.\n";
    expect(blocks(md)).toEqual([
      { kind: "paragraph", runs: [{ text: "One two." }] },
      { kind: "list", items: [[{ text: "A b." }], [{ text: "C." }]] },
    ]);
  });

  test("a file without its --- line fails loudly", () => {
    expect(() => blocks("# T\n\nText.")).toThrow(/no "---" line/);
  });
});

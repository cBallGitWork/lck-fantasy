import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { MS_PER_HOUR } from "../../shared/time";
import schema from "../schema";
import { modules } from "../test.setup";
import { LCK_2027 } from "../world/season";
import { joinPausedUntil, wrongCode } from "./wrongCodes";

const LIMIT = { count: 2, perHours: 1 };
const AT = Date.UTC(2027, 0, 15, 12);

describe("Join pauses after so many wrong codes (spec/08, Private leagues; Craig, 9 Dec 2026)", () => {
  test("data/lck holds Craig's numbers: 10 in an hour", () => {
    expect(LCK_2027.settings.wrongCodeLimit).toEqual({ count: 10, perHours: 1 });
  });

  test("at the limit Join pauses until the oldest wrong code in the window is an hour old; old ones are cleared", async () => {
    const t = convexTest(schema, modules);
    const wrong = (at: number, account = "sam") => t.run((ctx) => wrongCode(ctx, account, at, { rule: "noCode", code: "NOPE-2222" }));
    const paused = (at: number, account = "sam") => t.run((ctx) => joinPausedUntil(ctx, account, LIMIT, at));
    expect(await wrong(AT)).toEqual({ wrong: { rule: "noCode", code: "NOPE-2222" } });
    expect(await paused(AT + 1)).toBeNull();
    await wrong(AT + 1);
    expect(await paused(AT + 2)).toBe(AT + MS_PER_HOUR);
    // Another account counts apart.
    expect(await paused(AT + 2, "jo")).toBeNull();
    // The hour is up: Join is open again, and the codes older than the window are gone.
    expect(await paused(AT + MS_PER_HOUR)).toBeNull();
    expect((await t.run((ctx) => ctx.db.query("wrongCodes").collect())).map((row) => row.at)).toEqual([AT + 1]);
  });

  test("a season stored before the limit never pauses", async () => {
    const t = convexTest(schema, modules);
    for (let i = 0; i < 3; i++) await t.run((ctx) => wrongCode(ctx, "sam", AT, { rule: "removed" }));
    expect(await t.run((ctx) => joinPausedUntil(ctx, "sam", undefined, AT))).toBeNull();
  });
});

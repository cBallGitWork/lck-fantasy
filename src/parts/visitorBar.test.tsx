// @vitest-environment node
// The top bar's name on every page open to all: a visitor's has Log in › and none (spec/12, Home), a manager's their own team's.
import { expect, test } from "vitest";
import { SIGNED_IN } from "../fixtures/week3";
import { PATHS } from "../paths";
import { htmlAt, plain } from "../testing/render";
import { NO_SIGN_IN, type SignIn } from "./index";
import { LOG_IN } from "./words";

/** The page's top bar at `path`. */
const barAt = async (path: string, signIn: Partial<SignIn>) => /<nav class="top-bar"[\s\S]*?<\/nav>/.exec(await htmlAt(path, { ...NO_SIGN_IN, ...signIn }))?.[0];

const OPEN_TO_ALL = [PATHS.stats, PATHS.hub, PATHS.priceChanges, PATHS.help, PATHS.privacy, "/series/nope", "/player/nope", "/nope"];

test.each(OPEN_TO_ALL)("%s", async (path) => {
  const visitor = await barAt(path, { signedOut: true });
  expect(visitor).toContain(LOG_IN);
  expect(visitor).not.toContain(SIGNED_IN);
  expect(await barAt(path, {})).toContain(SIGNED_IN);
});

test.each(OPEN_TO_ALL)("%s names the signed-in manager's own team, never the made-up one", async (path) => {
  const mine = await barAt(path, { signedIn: true, teamName: "TSM" });
  expect(plain(mine ?? "")).toContain("TSM ▾");
  expect(mine).not.toContain(SIGNED_IN);
  const unread = await barAt(path, { signedIn: true, teamName: null });
  expect(unread).not.toContain(SIGNED_IN);
});

// @vitest-environment node
// A visitor's top bar has Log in › and no manager's name, on every page open to all (spec/12, Home).
import { expect, test } from "vitest";
import { SIGNED_IN } from "../fixtures/week3";
import { PATHS } from "../paths";
import { htmlAt } from "../testing/render";
import { NO_SIGN_IN } from "./index";
import { LOG_IN } from "./words";

/** The page's top bar at `path`. */
const barAt = async (path: string, signedOut: boolean) => /<nav class="top-bar"[\s\S]*?<\/nav>/.exec(await htmlAt(path, { ...NO_SIGN_IN, signedOut }))?.[0];

test.each([PATHS.stats, PATHS.hub, PATHS.priceChanges, PATHS.help, PATHS.privacy, "/series/nope", "/player/nope", "/nope"])("%s", async (path) => {
  const visitor = await barAt(path, true);
  expect(visitor).toContain(LOG_IN);
  expect(visitor).not.toContain(SIGNED_IN);
  expect(await barAt(path, false)).toContain(SIGNED_IN);
});

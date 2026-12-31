import { describe, expect, test, vi } from "vitest";
import { keepTried, signedInBack, stayOnceClosed, unfinishedSignIn } from "./signIn";

/** A tab's storage, held in memory. */
function tab() {
  const kept = new Map<string, string>();
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value), removeItem: (key: string) => void kept.delete(key) };
}

describe("a sign-in the tab came back from (spec/09, Signing in again)", () => {
  test("back with no code, the provider tried is named, once", () => {
    const storage = tab();
    keepTried(storage, "discord");
    expect(unfinishedSignIn(storage, "")).toBe("discord");
    expect(unfinishedSignIn(storage, "")).toBeNull();
  });

  test("back with a code, it worked: nothing is said, then or later", () => {
    const storage = tab();
    keepTried(storage, "discord");
    expect(unfinishedSignIn(storage, "?code=123")).toBeNull();
    expect(unfinishedSignIn(storage, "")).toBeNull();
  });

  test("back signed in is the address with a code, so a save kept for the log-in may go through", () => {
    expect(signedInBack("?code=123")).toBe(true);
    expect(signedInBack("?view=list")).toBe(false);
    expect(signedInBack("")).toBe(false);
  });

  test("with no sign-in tried, or storage blocked, nothing is said", () => {
    expect(unfinishedSignIn(tab(), "")).toBeNull();
    keepTried(undefined, "discord");
    expect(unfinishedSignIn(undefined, "")).toBeNull();
  });
});

// The testers, 31 Dec 2026: the sheet closed on a slow connection, and the browser left for Google anyway.
describe("a sign-in called off by closing its sheet", () => {
  test("stops the browser leaving, whether closed before it was sent on its way or after, and is not said to have failed later", () => {
    for (const when of ["before", "after"]) {
      const storage = tab();
      const sheet = new AbortController();
      const stop = vi.fn();
      keepTried(storage, "google");
      if (when === "before") sheet.abort();
      stayOnceClosed(sheet.signal, storage, stop);
      expect(stop).toHaveBeenCalledTimes(when === "before" ? 1 : 0);
      sheet.abort();
      expect(stop).toHaveBeenCalledOnce();
      expect(unfinishedSignIn(storage, "")).toBeNull();
    }
  });
});

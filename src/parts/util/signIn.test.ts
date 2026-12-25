import { describe, expect, test } from "vitest";
import { keepTried, unfinishedSignIn } from "./signIn";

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

  test("with no sign-in tried, or storage blocked, nothing is said", () => {
    expect(unfinishedSignIn(tab(), "")).toBeNull();
    keepTried(undefined, "discord");
    expect(unfinishedSignIn(undefined, "")).toBeNull();
  });
});

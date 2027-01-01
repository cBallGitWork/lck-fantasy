import { useEffect, useState } from "react";

/** How long a copy key reads Copied before its own words come back. */
const COPIED_FOR_MS = 2000;

/** Copies to the clipboard, saying whether it did; a missing or refused clipboard is logged, never dropped. */
export async function copyText(what: string, words: string): Promise<boolean> {
  if (!navigator.clipboard) {
    console.error(`${what}: no clipboard here`, words);
    return false;
  }
  try {
    await navigator.clipboard.writeText(words);
    return true;
  } catch (err) {
    console.error(`${what} failed`, err);
    return false;
  }
}

/** What the last press of a copy key did; null before one, or once Copied has shown. */
export type CopyResult = "copied" | "failed" | null;

/** A copy key's last press, and what presses it: Copied lasts a moment, a refusal until the next press. */
export function useCopied(onCopy: () => Promise<boolean>): { result: CopyResult; press: () => void } {
  const [result, setResult] = useState<CopyResult>(null);
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(null), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [result]);
  return { result, press: () => void onCopy().then((done) => setResult(done ? "copied" : "failed")) };
}

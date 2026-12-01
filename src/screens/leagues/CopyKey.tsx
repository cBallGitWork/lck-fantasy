import { useEffect, useState, type ReactNode } from "react";
import { OutlinedKey, WarnMark } from "../../parts";
import { WORDS } from "./words";

/** How long a copy key reads Copied before its own words come back. */
const COPIED_FOR_MS = 2000;

/** Copies to the clipboard, saying whether it did; a missing or refused clipboard is logged, never dropped. */
export async function copy(what: string, words: string): Promise<boolean> {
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

/**
 * Copy code, Copy link: reads Copied for a moment once the clipboard holds it. A clipboard that refuses says so beside the key, after
 * the warning mark, until the next press (plate.md, States: Error).
 */
export function CopyKey({ children, onCopy }: { children: ReactNode; onCopy: () => Promise<boolean> }) {
  const [result, setResult] = useState<CopyResult>(null);
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(null), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [result]);
  return (
    <CopyKeyFace result={result} onPress={() => void onCopy().then((done) => setResult(done ? "copied" : "failed"))}>
      {children}
    </CopyKeyFace>
  );
}

/** What the last press of a copy key did; null before one, or once Copied has shown. */
export type CopyResult = "copied" | "failed" | null;

/** A copy key as its last press left it. */
export function CopyKeyFace({ children, result, onPress }: { children: ReactNode; result: CopyResult; onPress: () => void }) {
  return (
    <span className="leagues__copy">
      <OutlinedKey onClick={onPress}>{result === "copied" ? WORDS.copied : children}</OutlinedKey>
      {result === "failed" && (
        <span className="leagues__copy-error" role="alert">
          <WarnMark />
          {WORDS.copyFailed}
        </span>
      )}
    </span>
  );
}

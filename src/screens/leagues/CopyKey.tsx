import { useEffect, useState, type ReactNode } from "react";
import { OutlinedKey, WarnMark } from "../../parts";
import { QuietKey } from "./QuietKey";
import { joinLink } from "./server";
import type { LeagueView, PrivateLeague } from "./types";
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

/** Copies a private league's code. */
export const copyCode = (league: PrivateLeague) => copy(WORDS.copyCode, league.code);

/** Copies a private league's join link; no other league has one. */
export const copyLink = (league: LeagueView) => (league.kind === "private" ? copy(WORDS.copyLink, joinLink(league.code)) : Promise.resolve(false));

/**
 * Copy code, Copy link: reads Copied for a moment once the clipboard holds it. A clipboard that refuses says so beside the key, after
 * the warning mark, until the next press (plate.md, States: Error). `quiet`: the key in a league's header.
 */
export function CopyKey({ children, onCopy, quiet }: { children: ReactNode; onCopy: () => Promise<boolean>; quiet?: boolean }) {
  const [result, setResult] = useState<CopyResult>(null);
  useEffect(() => {
    if (result !== "copied") return;
    const timer = setTimeout(() => setResult(null), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [result]);
  return (
    <CopyKeyFace result={result} quiet={quiet} onPress={() => void onCopy().then((done) => setResult(done ? "copied" : "failed"))}>
      {children}
    </CopyKeyFace>
  );
}

/** What the last press of a copy key did; null before one, or once Copied has shown. */
export type CopyResult = "copied" | "failed" | null;

/** A copy key as its last press left it. */
export function CopyKeyFace({ children, result, onPress, quiet = false }: { children: ReactNode; result: CopyResult; onPress: () => void; quiet?: boolean }) {
  const Key = quiet ? QuietKey : OutlinedKey;
  return (
    <span className="leagues__copy">
      <Key onClick={onPress}>{result === "copied" ? WORDS.copied : children}</Key>
      {result === "failed" && (
        <span className="leagues__copy-error" role="alert">
          <WarnMark />
          {WORDS.copyFailed}
        </span>
      )}
    </span>
  );
}

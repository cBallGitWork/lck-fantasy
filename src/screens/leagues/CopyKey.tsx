import { useEffect, useState, type ReactNode } from "react";
import { OutlinedKey } from "../../parts";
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

/** Copy code, Copy link: reads Copied for a moment once the clipboard holds it. */
export function CopyKey({ children, onCopy }: { children: ReactNode; onCopy: () => Promise<boolean> }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copied]);
  return <OutlinedKey onClick={() => void onCopy().then(setCopied)}>{copied ? WORDS.copied : children}</OutlinedKey>;
}

import type { ReactNode } from "react";
import { COPY, copyText, OutlinedKey, useCopied, WarnMark, type CopyResult } from "../../parts";
import { QuietKey } from "./QuietKey";
import { joinLink } from "./server";
import type { LeagueView, PrivateLeague } from "./types";
import { WORDS } from "./words";

/** Copies a private league's code. */
export const copyCode = (league: PrivateLeague) => copyText(WORDS.copyCode, league.code);

/** Copies a private league's join link; no other league has one. */
export const copyLink = (league: LeagueView) => (league.kind === "private" ? copyText(COPY.link, joinLink(league)) : Promise.resolve(false));

/**
 * Copy code, Copy link: reads Copied for a moment once the clipboard holds it. A clipboard that refuses says so beside the key, after
 * the warning mark, until the next press (plate.md, States: Error). `quiet`: the key in a league's header.
 */
export function CopyKey({ children, onCopy, quiet }: { children: ReactNode; onCopy: () => Promise<boolean>; quiet?: boolean }) {
  const { result, press } = useCopied(onCopy);
  return (
    <CopyKeyFace result={result} quiet={quiet} onPress={press}>
      {children}
    </CopyKeyFace>
  );
}

/** A copy key as its last press left it. */
export function CopyKeyFace({ children, result, onPress, quiet = false }: { children: ReactNode; result: CopyResult; onPress: () => void; quiet?: boolean }) {
  const Key = quiet ? QuietKey : OutlinedKey;
  return (
    <span className="leagues__copy">
      <Key onClick={onPress}>{result === "copied" ? COPY.copied : children}</Key>
      {result === "failed" && (
        <span className="leagues__copy-error" role="alert">
          <WarnMark />
          {COPY.failed}
        </span>
      )}
    </span>
  );
}

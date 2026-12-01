import { DOT } from "../../parts";
import type { Stream } from "../../fixtures/streams";

/** A stream as a key names it, `LCK · 한국어`: its language read in its own tongue (plate.md, Accessibility). */
export function StreamLabel({ stream }: { stream: Stream }) {
  return (
    <>
      {stream.name}
      {DOT}
      <span lang={stream.lang}>{stream.language}</span>
    </>
  );
}

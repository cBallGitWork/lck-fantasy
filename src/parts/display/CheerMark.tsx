import type { CheerKind } from "../words";
import { cx } from "../util/cx";
import "./CheerMark.css";

/** A cheer's thumb up or a jeer's thumb down, in the words' colour; its holder sizes it with `className`. Unseen by a screen reader, as the word beside it says which. */
export function CheerMark({ kind, className }: { kind: CheerKind; className?: string }) {
  return (
    <svg className={cx("cheer-mark", kind === "jeer" && "cheer-mark--jeer", className)} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M1 21h4V9H1zM23 10c0-1.1-.9-2-2-2h-6.3l.9-4.6v-.3c0-.4-.1-.8-.4-1.1L14.2 1 7.6 7.6C7.2 8 7 8.5 7 9v10c0 1.1.9 2 2 2h9c.8 0 1.5-.5 1.8-1.2l3-7c.1-.3.2-.5.2-.8z" />
    </svg>
  );
}

import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { TAG_WORD } from "../words";
import "./Tag.css";

/** `live` is filled; `notFinal` is dashed, but filled as a `chip`. */
type TagKind = "plain" | "live" | "notFinal";

/**
 * A square box, 12px, sentence case: `Live`, `Not final`, `Final`. Never the team cap (plate.md). `chip` is the state
 * under a head figure (plate.md, Rules 14): small capitals, filled.
 */
export function Tag({ kind = "plain", chip, children }: { kind?: TagKind; chip?: boolean; children: ReactNode }) {
  return <span className={cx("tag", kind === "live" && "tag--live", kind === "notFinal" && "tag--not-final", chip && "tag--chip")}>{children}</span>;
}

/** `Live`, filled. */
export const LiveTag = ({ chip }: { chip?: boolean }) => (
  <Tag kind="live" chip={chip}>
    {TAG_WORD.live}
  </Tag>
);

/** `Not final`, dashed, or filled as a `chip`. */
export const NotFinalTag = ({ chip }: { chip?: boolean }) => (
  <Tag kind="notFinal" chip={chip}>
    {TAG_WORD.notFinal}
  </Tag>
);

/** A week's or a series' state: `Final`, or `Not final` until it is. */
export const FinalTag = ({ final, chip }: { final: boolean; chip?: boolean }) => (final ? <Tag chip={chip}>{TAG_WORD.final}</Tag> : <NotFinalTag chip={chip} />);

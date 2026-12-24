import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { TAG_WORD } from "../words";
import "./Tag.css";

/** `live` is filled; `notFinal` is dashed. */
type TagKind = "plain" | "live" | "notFinal";

/** A square box, 12px, sentence case: `Live`, `Not final`, `Final`. Never the team cap (plate.md). `filled` is a week's state by its head: one filled chip in capitals (plate.md, Rules 14). */
export function Tag({ kind = "plain", filled = false, children }: { kind?: TagKind; filled?: boolean; children: ReactNode }) {
  return <span className={cx("tag", kind === "live" && "tag--live", kind === "notFinal" && "tag--not-final", filled && "tag--filled")}>{children}</span>;
}

/** `Live`, filled. */
export const LiveTag = () => <Tag kind="live">{TAG_WORD.live}</Tag>;

/** `Not final`, dashed. */
export const NotFinalTag = ({ filled }: { filled?: boolean }) => (
  <Tag kind="notFinal" filled={filled}>
    {TAG_WORD.notFinal}
  </Tag>
);

/** A week's or a series' state: `Final`, or `Not final` until it is. */
export const FinalTag = ({ final, filled }: { final: boolean; filled?: boolean }) => (final ? <Tag filled={filled}>{TAG_WORD.final}</Tag> : <NotFinalTag filled={filled} />);

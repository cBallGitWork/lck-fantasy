import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { TAG_WORD } from "../words";
import "./Tag.css";

/** `live` is filled; `notFinal` is dashed; `final` is the filled chip under a head figure, in heavy capitals. */
type TagKind = "plain" | "live" | "notFinal" | "final";

/** A square box, 12px, sentence case: `Live`, `Not final`, `Final`. Never the team cap (plate.md). */
export function Tag({ kind = "plain", children }: { kind?: TagKind; children: ReactNode }) {
  return <span className={cx("tag", kind === "live" && "tag--live", kind === "notFinal" && "tag--not-final", kind === "final" && "tag--final")}>{children}</span>;
}

/** `Live`, filled. */
export const LiveTag = () => <Tag kind="live">{TAG_WORD.live}</Tag>;

/** `Not final`, dashed. */
export const NotFinalTag = () => <Tag kind="notFinal">{TAG_WORD.notFinal}</Tag>;

/** A week's or a series' state: `Final`, or `Not final` until it is. `chip`: Final on the filled chip, set under the head figure it speaks for (plate.md, rule 14; Points). */
export const FinalTag = ({ final, chip = false }: { final: boolean; chip?: boolean }) => (final ? <Tag kind={chip ? "final" : "plain"}>{TAG_WORD.final}</Tag> : <NotFinalTag />);

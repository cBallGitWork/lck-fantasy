import { BREAK_WORDS, cx, EmptySlot, HEADS } from "../parts";
import { RoleIcon } from "./RoleIcon";
import "./EmptySquad.css";
import { BENCH_SLOTS, LINEUP_ORDER } from "./roles";
import { benchName, ROLE_NAME } from "./words";

/**
 * The squad between the splits (approved/between-splits/, What binds 3 and 6): the seven in role order, the Flex and
 * the Coach a little apart, then the bench's two. All nine are empty and none can be tapped. On a phone they are short
 * rows, under `title` (`Team`) and `Bench`.
 */
export function EmptySquad({ title = BREAK_WORDS.team, className }: { title?: string; className?: string }) {
  return (
    <div className={cx("empty-squad", className)}>
      <section aria-label={title}>
        <h2 className="empty-squad__label empty-squad__label--phone">{title}</h2>
        <div className="empty-squad__slots">
          {LINEUP_ORDER.map((slot) => (
            <div key={slot} className={cx("empty-squad__slot", slot === "flex" && "empty-squad__slot--apart")}>
              <EmptySlot icon={<RoleIcon role={slot} solid unread />} role={ROLE_NAME[slot]} takes={ROLE_NAME[slot]} />
            </div>
          ))}
        </div>
      </section>
      <section className="empty-squad__bench" aria-label={HEADS.bench}>
        <h2 className="empty-squad__label">{HEADS.bench}</h2>
        <div className="empty-squad__rows">
          {BENCH_SLOTS.map((slot, i) => (
            <EmptySlot key={slot} role={benchName(i + 1)} takes={benchName(i + 1)} benchOrder={i + 1} />
          ))}
        </div>
      </section>
    </div>
  );
}

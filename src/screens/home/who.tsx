import { cx, RowPlayer, Yours } from "../../parts";
import type { Named } from "./types";

/** A player named in a row: his team's bar and code, then his name, `T1 Faker` (plate.md, Parts); barred and lifted when he is yours. */
export function Who({ who }: { who: Named }) {
  return (
    <span className={cx("home__who", who.mine && "yours")}>
      <RowPlayer team={who.team} id={who.id} name={who.name} go={who.go} />
      {who.mine && <Yours />}
    </span>
  );
}

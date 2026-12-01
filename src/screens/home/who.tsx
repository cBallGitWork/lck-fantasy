import { FactMark, MeDot, RowPlayer } from "../../parts";
import { birthdayIn, NOW_WEEK } from "../../fixtures/weeks";
import { Cake, MarkBadge } from "../../rift";
import type { FactKind, Named } from "./types";
import { FACT_WORD } from "./words";

/** A player named in a row: his team's bar and code, then his name, `T1 Faker` (plate.md, Parts); the dot when he is yours. */
export function Who({ who }: { who: Named }) {
  return (
    <span className="home__who">
      <RowPlayer team={who.team} name={who.name} />
      {who.mine && <MeDot />}
      <Cake on={birthdayIn(who.name, NOW_WEEK)} />
    </span>
  );
}

/** A fact's word with its 20px mark before it (plate.md, Parts, A fact's mark): Most captained's is the Captain's C. */
export function FactLabel({ kind }: { kind: FactKind }) {
  return (
    <span className="home__fact home__mid">
      {kind === "captained" ? <MarkBadge mark="C" fact /> : <FactMark kind={kind} />}
      {FACT_WORD[kind]}
    </span>
  );
}

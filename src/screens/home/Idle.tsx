import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { BenchRow, captainHint, cx, flexAs, StarterSlot, Tag, type SeriesRow } from "../../parts";
import { benchPlace, EmptySquad, ROLE_NAME, RoleIcon, type SlotKey } from "../../rift";
import { newsOf, seriesOf } from "./lineup";
import type { Doubt, HomeIdleData, PlayedBuff } from "./types";
import { lineupTitle, WORDS } from "./words";

/** A role's icon as the lineup draws it: all in the text colour, unread, since the role's word stands beside it. */
const iconOf = (role: SlotKey) => <RoleIcon role={role} solid unread />;

/**
 * The object with nothing live (approved/home/, What binds 3, 9 and 18): `Week N lineup` under a heavy rule, the seven
 * starters in one row, then the bench in its order. With Bench Boost played the bench stands in the lineup as two
 * more starters (`1. Mid`) and its row goes; the played buff is a tag by the title. `week` is the week's series,
 * where they are the lineup's week's, so each starter's series carry their day; `doubts` the starters who may not play.
 * With no team saved for the split the slots stand empty (spec/03).
 */
export function LineupPanel({ data, buff, week, doubts }: { data: HomeIdleData; buff?: PlayedBuff; week?: readonly SeriesRow[]; doubts: readonly Doubt[] }) {
  const boost = buff?.effect === "benchBoost";
  const title = lineupTitle(data.lineupWeek);
  if (data.lineup.length === 0)
    return (
      <section className="home__lineup" aria-label={title}>
        <h2 className="home__label home__lineup-head">{title}</h2>
        <EmptySquad />
      </section>
    );
  const plays = (team: string, opponents: readonly string[]) => (week ? seriesOf(team, week) : opponents.map((opponent) => ({ day: "", opponent })));
  return (
    <section className="home__lineup" aria-label={title}>
      <h2 className="home__label home__lineup-head">
        {title}
        {buff && <Tag>{buff.name}</Tag>}
      </h2>
      <div className={cx("home__slots", boost && "home__slots--nine")}>
        {data.lineup.map((p) => (
          <StarterSlot
            key={p.slot}
            icon={iconOf(p.slot)}
            role={p.plays ? flexAs(ROLE_NAME[p.slot], ROLE_NAME[p.plays]) : ROLE_NAME[p.slot]}
            team={p.team}
            name={p.name}
            captain={p.mark === "C"}
            captainLine={captainHint(buff?.effect === "doubleCaptain" ? DOUBLE_CAPTAIN_MULTIPLIER : CAPTAIN_MULTIPLIER)}
            news={newsOf(p.name, doubts) ?? (p.news === undefined ? undefined : { flag: p.news, note: "" })}
            series={plays(p.team, p.opponents)}
          />
        ))}
        {boost && data.bench.map((p, i) => <StarterSlot key={p.name} icon={iconOf(p.role)} role={benchPlace(i + 1, p.role)} team={p.team} name={p.name} series={plays(p.team, p.opponents)} />)}
      </div>
      {!boost && (
        <div className="home__bench">
          <h3 className="home__label">{WORDS.bench}</h3>
          {data.bench.map((p, i) => (
            <BenchRow key={p.name} order={i + 1} icon={iconOf(p.role)} role={ROLE_NAME[p.role]} team={p.team} name={p.name} />
          ))}
        </div>
      )}
    </section>
  );
}

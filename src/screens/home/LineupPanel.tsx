import { against, BenchRow, benchPlays, captainHint, flexAs, lineupTitle, NONE, type SeriesRow, SlotRow, StarterSlot, Tag, usePhone } from "../../parts";
import { EmptySquad, ROLE_NAME, RoleIcon, type SlotKey } from "../../rift";
import { captainBy, newsOf, seriesOf } from "./lineup";
import type { Doubt, HomeIdleData, PlayedBuff } from "./types";
import { WORDS } from "./words";

/** A role's icon as the lineup draws it: all in the text colour, unread, since the role's word stands beside it. */
const iconOf = (role: SlotKey) => <RoleIcon role={role} solid unread />;

/**
 * The object with nothing live (approved/home/, What binds 3, 9 and 18): `Week N lineup` on its band, the seven
 * starters in one row, then the bench in its order, on a phone rows as the starters'. A played buff is a tag by the
 * title. `week` is the week's series, where they are the lineup's week's, so each starter's series carry their day; `doubts` the starters who may not play.
 * With no team saved for the split, the nine waiting on Pick your squad tagged `Not saved`, else empty slots (spec/03, spec/12).
 */
export function LineupPanel({ data, buff, week, doubts }: { data: HomeIdleData; buff?: PlayedBuff; week?: readonly SeriesRow[]; doubts: readonly Doubt[] }) {
  const phone = usePhone();
  const title = lineupTitle(data.lineupWeek);
  if (data.lineup.length === 0)
    return (
      <div className="home__lineup">
        <EmptySquad title={title} />
      </div>
    );
  const plays = (team: string, opponents: readonly string[]) => (week ? seriesOf(team, week) : opponents.map((opponent) => ({ day: "", opponent })));
  const opponentsOf = (team: string, opponents: readonly string[]) => {
    const codes = plays(team, opponents).map((s) => s.opponent);
    return codes.length > 0 ? against(codes) : NONE;
  };
  return (
    <div className="home__lineup">
      <SlotRow
        title={title}
        after={
          <>
            {buff && <Tag>{buff.name}</Tag>}
            {data.unsaved && <Tag>{WORDS.notSaved}</Tag>}
          </>
        }
      >
        {data.lineup.map((p) => (
          <StarterSlot
            key={p.slot}
            icon={iconOf(p.slot)}
            role={p.plays ? flexAs(ROLE_NAME[p.slot], ROLE_NAME[p.plays]) : ROLE_NAME[p.slot]}
            team={p.team}
            id={p.id}
            name={p.name}
            go={p.go}
            captain={p.mark === "C"}
            captainLine={captainHint(captainBy(buff))}
            news={newsOf(p.name, doubts) ?? (p.news === undefined ? undefined : { flag: p.news, note: "" })}
            series={plays(p.team, p.opponents)}
          />
        ))}
      </SlotRow>
      <div className="home__bench">
        <h3 className="home__bench-head caps-label">{WORDS.bench}</h3>
        {data.bench.map((p, i) =>
          phone ? (
            <StarterSlot key={p.name} icon={iconOf(p.role)} role={benchPlays(i + 1, ROLE_NAME[p.role])} team={p.team} id={p.id} name={p.name} go={p.go} series={plays(p.team, p.opponents)} />
          ) : (
            <BenchRow key={p.name} order={i + 1} icon={iconOf(p.role)} role={ROLE_NAME[p.role]} team={p.team} id={p.id} name={p.name} note={opponentsOf(p.team, p.opponents)} go={p.go} />
          ),
        )}
      </div>
    </div>
  );
}

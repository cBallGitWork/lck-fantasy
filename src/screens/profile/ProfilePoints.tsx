import { AutoSubMark, BenchStrip, CaptainMark, captainHint, captainSum, cx, GoLink, Hint, lineupTitle, LiveMark, Loading, NONE, pointsOf, SlotRow, StarterSlot, usePhone } from "../../parts";
import { cardGo } from "../../paths";
import { BENCH_SLOTS, EmptySquad, isBench, slotWords, SQUAD_SIZE, SquadTable, WeekRow, type PersonRole, type SquadSlot } from "../../rift";
import { buffEffect, captainTimes } from "./buffs";
import type { PointsWeek, ProfilePick } from "./fixtures";
import { weekTeam, WORDS } from "./words";

/** The role he plays: his own where his slot doesn't say it, never guessed; a bench or Flex pick with none is an error. */
function roleOf({ slot, plays, name }: ProfilePick): PersonRole {
  if (plays) return plays;
  if (isBench(slot) || slot === "flex") throw new Error(`${name} is on ${slot} with no role`);
  return slot;
}

const totalOf = (pick: ProfilePick, quiet: boolean) =>
  pick.points === undefined ? (
    <span role="img" aria-label={WORDS.noPoints}>
      {NONE}
    </span>
  ) : (
    <span className={cx("num", quiet && "profile__off")}>{pointsOf(pick.points)}</span>
  );

/** One of the nine on a phone, Points' own row, a link to his card. */
function PhoneRow({ pick, order, times, counts }: { pick: ProfilePick; order?: number; times: number; counts: boolean }) {
  const role = roleOf(pick);
  const live = pick.series.some((s) => s.live);
  return (
    <GoLink className="profile__row" go={cardGo(pick.id, role === "coach")}>
      <StarterSlot
        short
        {...slotWords(pick.slot, role)}
        benchOrder={order}
        team={pick.team}
        id={pick.id}
        name={pick.name}
        captain={pick.mark !== undefined}
        total={totalOf(pick, order !== undefined && !counts)}
        corner={
          (pick.own !== undefined || pick.autoSub || live) && (
            <>
              {pick.own !== undefined && <span className="num">{captainSum(pick.own, pick.by ?? times)}</span>}
              {pick.autoSub && <AutoSubMark />}
              {live && <LiveMark bare />}
            </>
          )
        }
        {...(pick.series.length === 0 ? { note: WORDS.didntPlay } : { series: pick.series.map(({ day, opponent, result }) => ({ day, opponent, end: result })) })}
        opens="closed"
      />
    </GoLink>
  );
}

/** The nine on a desk, Points' own rows: his week with its scores, then what it gave; a row opens his card. */
function Squad({ title, starters, bench, times, counts }: { title: string; starters: readonly ProfilePick[]; bench: readonly ProfilePick[]; times: number; counts: boolean }) {
  const row = (pick: ProfilePick, slot: SquadSlot, benchOrder?: number) => {
    const role = roleOf(pick);
    return (
      <WeekRow
        key={slot}
        slot={slot}
        benchOrder={benchOrder}
        player={{ ...pick, role }}
        aside={
          <>
            {pick.mark && (
              <Hint onKey line={captainHint(pick.by ?? times)}>
                <CaptainMark size="fact" />
              </Hint>
            )}
            {pick.autoSub && <AutoSubMark />}
          </>
        }
        series={pick.series.map(({ day, opponent, result, live }) => ({
          day,
          opponent,
          end: result && (
            <>
              <span className="num">{result}</span>
              {live && <LiveMark bare />}
            </>
          ),
        }))}
        note={pick.series.length === 0 ? WORDS.didntPlay : undefined}
        end={
          <>
            {pick.own !== undefined && <span className="squad-table__sum">{captainSum(pick.own, pick.by ?? times)}</span>}
            {totalOf(pick, benchOrder !== undefined && !counts)}
          </>
        }
        go={cardGo(pick.id, role === "coach")}
      />
    );
  };
  return (
    <SquadTable title={title} bare ends="points">
      {starters.map((pick) => row(pick, pick.slot))}
      {bench.map((pick, i) => row(pick, BENCH_SLOTS[i]!, i + 1))}
    </SquadTable>
  );
}

/**
 * Points (What binds 6 to 8, 17 and 18): the week's seven starters on a band, in role order,
 * then the bench in its order. A week whose team hasn't been read yet shows it loading.
 */
export function ProfilePoints({ week }: { week: PointsWeek }) {
  const phone = usePhone();
  if (!week.team) return <Loading rows={SQUAD_SIZE} label={weekTeam(week.week)} />;
  // No team saved for the split scored zero (spec/03): the slots stand empty, as on Points.
  if (week.team.length === 0) return <EmptySquad list title={lineupTitle(week.week)} />;
  const starters = week.team.filter((pick) => !isBench(pick.slot));
  const bench = week.team.filter((pick) => isBench(pick.slot));
  const times = captainTimes(week.buff);
  const counts = buffEffect(week.buff) === "benchBoost";
  if (!phone) return <Squad title={lineupTitle(week.week)} starters={starters} bench={bench} times={times} counts={counts} />;
  return (
    <div className="profile__points">
      <SlotRow title={lineupTitle(week.week)}>
        {starters.map((pick) => (
          <PhoneRow key={pick.slot} pick={pick} times={times} counts={counts} />
        ))}
      </SlotRow>
      {bench.length > 0 && (
        <BenchStrip>
          {bench.map((pick, i) => (
            <PhoneRow key={pick.slot} pick={pick} order={i + 1} times={times} counts={counts} />
          ))}
        </BenchStrip>
      )}
    </div>
  );
}

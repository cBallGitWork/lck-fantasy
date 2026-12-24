import { Cake, type Column, DOT, GoLink, Loading, NotFinalTag, pointsOf, pointsOrNone, Table, Tag, TeamCode, weekName, WeekStep } from "../../parts";
import { cardGo, managerWeekGo } from "../../paths";
import { DoubleCaptainOn, isBench, MarkBadge, ROLE_NAME, SQUAD_SIZE } from "../../rift";
import type { PointsWeek, ProfilePick } from "./fixtures";
import { weekTeam, WORDS } from "./words";

const onBench = (pick: ProfilePick) => isBench(pick.slot);

/** The slot as the table names it: `Top`, `Flex · Top`, `Bench 1 · Mid`. */
function pickSlot(pick: ProfilePick): string {
  const plays = pick.plays ? `${DOT}${ROLE_NAME[pick.plays]}` : "";
  if (isBench(pick.slot)) return `${WORDS.bench} ${pick.slot.slice(-1)}${plays}`;
  return `${ROLE_NAME[pick.slot]}${plays}`;
}

/**
 * Points: ‹ week ›, her points with Average and Highest, Not final and the buff; then her team in
 * role order with the C, each player's points and series, and the bench.
 */
export function ProfilePoints({ week, onWeek, hasPrev, hasNext }: { week: PointsWeek; onWeek?: (week: number) => void; hasPrev: boolean; hasNext: boolean }) {
  const starters = week.team?.filter((pick) => !onBench(pick)) ?? [];
  const bench = week.team?.filter(onBench) ?? [];
  return (
    <section className="profile__points" aria-label={weekName(week.week)}>
      <div className="profile__week">
        <WeekStep prev={hasPrev ? () => onWeek?.(week.week - 1) : undefined} next={hasNext ? () => onWeek?.(week.week + 1) : undefined}>
          <h2 className="profile__week-name">{weekName(week.week)}</h2>
        </WeekStep>
        <b className="profile__week-points num">{pointsOf(week.points)}</b>
        {week.average !== undefined && (
          <span className="profile__week-fig">
            {WORDS.average} <b className="num">{week.average}</b>
          </span>
        )}
        {week.highest !== undefined && week.highestBy && (
          <GoLink className="profile__week-fig" go={managerWeekGo(week.highestBy, week.week)}>
            {WORDS.highest} <b className="num">{week.highest}</b> ›
          </GoLink>
        )}
        {!week.final && <NotFinalTag />}
        {week.buff && <Tag>{week.buff}</Tag>}
      </div>
      {week.team ? (
        <DoubleCaptainOn on={week.buff === "Double Captain"}>
          <Table
            columns={PICK_COLUMNS}
            rows={[...starters, ...bench]}
            rowKey={(pick) => pick.slot}
            subAbove={(pick) => (pick === bench[0] ? { head: WORDS.bench } : undefined)}
          />
        </DoubleCaptainOn>
      ) : (
        <Loading rows={SQUAD_SIZE} label={weekTeam(week.week)} />
      )}
    </section>
  );
}

const PICK_COLUMNS: Column<ProfilePick>[] = [
  { key: "slot", head: WORDS.slot, width: "colSlot", cell: (pick) => <small>{pickSlot(pick)}</small> },
  {
    key: "player",
    head: WORDS.player,
    width: "colPlayer",
    cell: (pick) => (
      <>
        <TeamCode team={pick.team} />{" "}
        <GoLink className="profile__name" go={cardGo(pick.id, pick.slot === "coach")}>
          {pick.name}
          <Cake name={pick.name} />
        </GoLink>
        {pick.mark && <MarkBadge mark={pick.mark} className="profile__mark" />}
      </>
    ),
  },
  { key: "pts", head: WORDS.pts, figure: true, width: "colPts", cell: (pick) => pointsOrNone(pick.points) },
  {
    key: "series",
    head: WORDS.series,
    cell: (pick) => (
      <small>
        {pick.note ??
          pick.series.map((line) => (
            <span key={line} className="profile__series">
              {line}
            </span>
          ))}
      </small>
    ),
  },
];

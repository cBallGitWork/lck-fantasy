import { useState } from "react";
import { Backdrop, FinalTag, GoLink, GoWord, Hint, HINTS, LiveTag, ArrowLink, NONE, OverallLine, PageFrame, pointsOf, tierName, WeekStep } from "../../parts";
import { managerWeekGo, PATHS } from "../../paths";
import { EmptySquad } from "../../rift";
import "./points.css";
import { PlayerWeek } from "./PointsCard";
import { Leagues, WeekSeries, YourWeek } from "./PointsSide";
import { Bench, Lineup } from "./PointsTeam";
import { startersProgress } from "./progress";
import type { PointsData } from "./types";
import { approx, hitLine, liveGame, progressLine, WORDS } from "./words";

/** Both tier gaps under Overall (What binds 1): `≈6 pts to Diamond IV`, `≈5 pts clear of Emerald II`, the number alone bold. */
function TierGapsLine({ tierGaps }: Pick<PointsData, "tierGaps">) {
  const gaps = [tierGaps.promote && { ...tierGaps.promote, words: WORDS.ptsTo }, tierGaps.demote && { ...tierGaps.demote, words: WORDS.ptsClearOf }].filter((gap) => gap !== null);
  if (gaps.length === 0) return null;
  return (
    <p className="points__gaps">
      {gaps.map((gap) => (
        <span key={gap.words} className="points__gap">
          <b className="num">{approx(gap.points)}</b> {gap.words} <Hint line={HINTS.tier}>{tierName(gap.tier)}</Hint>
        </span>
      ))}
    </p>
  );
}

/**
 * The week's total (What binds 2 and 12), bare on the region's backdrop: `Final` under it, `Not final` until the week
 * is, and until then `4 played · 1 live · 1 to play`; in a week with a points hit, what its extra transfers took.
 * Average at its left, a dash before anyone scores; Highest › at its right, that manager's team for the week, and Perfect
 * score after it, which is not a link.
 */
function Total({ data }: { data: PointsData }) {
  const progress = progressLine(startersProgress(data.starters));
  const highest = (
    <>
      {data.highest?.by ? <GoWord>{WORDS.highest}</GoWord> : <span>{WORDS.highest}</span>}{" "}
      <b className="num">{data.highest === null ? NONE : pointsOf(data.highest.points)}</b>
    </>
  );
  return (
    <div className="points__status">
      <Backdrop className="points__backdrop" />
      <p className="points__beside">
        <span>{WORDS.average}</span> <b className="num">{data.average ?? NONE}</b>
      </p>
      <div className="points__total">
        <b className="points__total-figure num">{pointsOf(data.total)}</b>
        <FinalTag chip final={data.final} />
        {data.hit && <p className="points__under num">{hitLine(data.hit.points, data.hit.transfers)}</p>}
        {!data.final && progress && <p className="points__under">{progress}</p>}
      </div>
      <div className="points__bests">
        {data.highest?.by ? (
          <GoLink go={managerWeekGo(data.highest.by, data.weekNumber)} className="points__beside">
            {highest}
          </GoLink>
        ) : (
          <p className="points__beside">{highest}</p>
        )}
        <p className="points__beside">
          <span>{WORDS.perfect}</span> <b className="num">{data.perfect === null ? NONE : pointsOf(data.perfect)}</b>
        </p>
      </div>
    </div>
  );
}

/**
 * Points (docs/design/approved/points/), one column: the head with the week's total; the lineup as a row of seven
 * slots; the tapped player's week under it, the Captain's before any tap; the bench; then Your week, the week's
 * series and Leagues side by side. On a phone the lineup is rows, every one closed as the page arrives, and a
 * player's week opens under his own row. A week with no team saved for its split scored zero: the slots stand empty (spec/03).
 */
export function PointsPage({
  data,
  open: firstOpen,
}: {
  data: PointsData;
  /** The player whose week is open, by name; none until a tap. */
  open?: string;
}) {
  const [open, setOpen] = useState(firstOpen);
  const squad = [...data.starters, ...data.bench];
  // Before any tap the desk shows the Captain's week; a phone's rows stay closed.
  const shown = squad.find((p) => p.name === open) ?? data.starters.find((p) => p.mark === "C");
  const toggle = (name: string) => setOpen((was) => (was === name ? undefined : name));
  const team = { open, shown: shown?.name, onOpen: toggle };
  return (
    <PageFrame screen="points" active="points" account={data.teamName} seriesLive={data.live !== undefined}>
      <header className="points__head">
        <div className="points__who">
          <div className="points__title">
            <h1>{WORDS.title}</h1>
            <span className="points__team">{data.teamName}</span>
          </div>
          {data.overall && <OverallLine compact standing={data.overall} split={data.overallSplit} className="points__overall" />}
          <TierGapsLine tierGaps={data.tierGaps} />
        </div>
        <div className="points__week">
          <WeekStep quiet prev={data.week.prev} next={data.week.next} className="points__step">
            <h2 className="points__week-name">{data.week.label}</h2>
          </WeekStep>
          <Total data={data} />
          {data.live && (
            <p className="points__live">
              <LiveTag />
              <b>{liveGame(data.live.home, data.live.away, data.live.game)}</b>
              <ArrowLink go={{ to: PATHS.live }}>{WORDS.watch}</ArrowLink>
            </p>
          )}
        </div>
      </header>
      <div className="points__work">
        {squad.length === 0 ? (
          <EmptySquad title={WORDS.lineup} />
        ) : (
          <>
            <Lineup starters={data.starters} {...team} />
            {shown && <PlayerWeek player={shown} />}
            <Bench bench={data.bench} {...team} />
          </>
        )}
      </div>
      <div className="points__columns">
        <div className="points__column">{data.yourWeek.length > 0 && <YourWeek picks={data.yourWeek} />}</div>
        <div className="points__column">{data.series.length > 0 && <WeekSeries week={data.weekNumber} series={data.series} />}</div>
        <div className="points__column">{data.leagues.length > 0 && <Leagues leagues={data.leagues} />}</div>
      </div>
    </PageFrame>
  );
}

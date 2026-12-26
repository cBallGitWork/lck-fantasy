import { useState, type ReactNode } from "react";
import { lineupTitle, Backdrop, cx, FinalTag, GoLink, GoWord, Hint, HINTS, LiveMark, LinkGo, NONE, OverallLine, PageFrame, pointsOf, tierName, usePhone, ViewToggle, WeekStep } from "../../parts";
import { managerWeekGo, PATHS } from "../../paths";
import { BOARD_VIEWS, EmptySquad, type BoardView } from "../../rift";
import "./points.css";
import { PlayerWeek } from "./PointsCard";
import { RiftBoard } from "./PointsRift";
import { Leagues, WeekSeries, YourWeek } from "./PointsSide";
import { Bench, Lineup } from "./PointsTeam";
import { startersProgress } from "./progress";
import type { PointsData } from "./types";
import { approx, hitLine, liveGame, progressLine, shortView, WORDS } from "./words";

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

/** Each view's icon on its key: the Rift with its mid lane, and three slots (What binds 17). */
const VIEW_ICON: Record<BoardView, ReactNode> = {
  rift: <path d="M5 1.5h9.5V11L11 14.5H1.5V5zM3 13 13 3" />,
  slots: <path d="M2.5 3v10M8 3v10M13.5 3v10" />,
};

/** `Rift view | Slots view` beside the team's name; `Rift | Slots` on a phone (What binds 17). */
function Views({ view, onChoose }: { view: BoardView; onChoose: (view: BoardView) => void }) {
  const phone = usePhone();
  const options = BOARD_VIEWS.map(({ value, label }) => ({
    value,
    label: (
      <>
        <svg className="points__view-icon" viewBox="0 0 16 16" aria-hidden="true">
          {VIEW_ICON[value]}
        </svg>
        {phone ? shortView(label) : label}
      </>
    ),
  }));
  return (
    <span className="points__views">
      <ViewToggle filled label={WORDS.view} options={options} chosen={view} onChoose={onChoose} />
    </span>
  );
}

/**
 * Points (docs/design/approved/points/), one column: the head with the week's total; the lineup, in Rift view on the
 * Rift with the tapped player's week and the bench beside it, in Slots view as a row of seven slots with his week and
 * the bench under it, the Captain's week before any tap; then Your week, the week's series and Leagues side by side.
 * On a phone Rift view's head is short and Overall stands under the bench; in Slots view the lineup is rows, every one
 * closed as the page arrives, and a player's week opens under his own row. A week with no team saved for its split scored zero: the slots stand empty (spec/03).
 */
export function PointsPage({
  data,
  open: firstOpen,
  view: firstView = "rift",
  onView,
}: {
  data: PointsData;
  /** The view it opens on: the one last chosen (spec/12). */
  view?: BoardView;
  /** The chosen view, for the browser to remember. */
  onView?: (view: BoardView) => void;
  /** The player whose week is open, by name; none until a tap. */
  open?: string;
}) {
  const [open, setOpen] = useState(firstOpen);
  const [view, setView] = useState(firstView);
  const phone = usePhone();
  const rift = view === "rift";
  const chooseView = (chosen: BoardView) => {
    setView(chosen);
    onView?.(chosen);
  };
  const squad = [...data.starters, ...data.bench];
  // Before any tap the desk shows the Captain's week; a phone's rows stay closed.
  const shown = squad.find((p) => p.name === open) ?? data.starters.find((p) => p.mark === "C");
  const toggle = (name: string) => setOpen((was) => (was === name ? undefined : name));
  const team = { open, shown: shown?.name, onOpen: toggle };
  const standing = (
    <>
      {data.overall && <OverallLine compact standing={data.overall} split={data.overallSplit} className="points__overall" />}
      <TierGapsLine tierGaps={data.tierGaps} />
    </>
  );
  return (
    <PageFrame screen="points" active="points" account={data.team} seriesLive={data.live !== undefined}>
      <header className={cx("points__head", rift && "points__head--rift")}>
        <div className="points__who">
          <div className="points__title">
            <h1>{WORDS.title}</h1>
            <span className="points__team">{data.team}</span>
            <Views view={view} onChoose={chooseView} />
          </div>
          {!(phone && rift) && standing}
        </div>
        <div className="points__week">
          <WeekStep quiet prev={data.week.prev} next={data.week.next} className="points__step">
            <h2 className="points__week-name">{data.week.label}</h2>
          </WeekStep>
          <Total data={data} />
          {data.live && (
            <p className="points__live">
              <LiveMark />
              <b>{liveGame(data.live.home, data.live.away, data.live.game)}</b>
              <LinkGo go={{ to: PATHS.live }}>{WORDS.watch}</LinkGo>
            </p>
          )}
        </div>
      </header>
      <div className="points__work">
        {squad.length === 0 ? (
          <EmptySquad title={lineupTitle(data.weekNumber)} />
        ) : rift ? (
          <RiftBoard starters={data.starters} bench={data.bench} player={shown} onTap={setOpen} />
        ) : (
          <>
            <Lineup title={lineupTitle(data.weekNumber)} starters={data.starters} {...team} />
            {shown && <PlayerWeek player={shown} />}
            <Bench bench={data.bench} {...team} />
          </>
        )}
      </div>
      {phone && rift && <div className="points__standing">{standing}</div>}
      <div className="points__columns">
        <div className="points__column">{data.yourWeek.length > 0 && <YourWeek picks={data.yourWeek} />}</div>
        <div className="points__column">{data.series.length > 0 && <WeekSeries week={data.weekNumber} series={data.series} />}</div>
        <div className="points__column">{data.leagues.length > 0 && <Leagues leagues={data.leagues} />}</div>
      </div>
    </PageFrame>
  );
}

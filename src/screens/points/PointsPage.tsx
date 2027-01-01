import { useState } from "react";
import { Backdrop, cx, FinalTag, GoLink, GoWord, lineupTitle, ArrowLink, LiveMark, NONE, PageFrame, pointsOf, SectionHead, usePhone, ViewToggle, weekLines, WeekStep } from "../../parts";
import { managerWeekGo, PATHS } from "../../paths";
import { BOARD_VIEWS, EmptySquad, SquadSide, type BoardView } from "../../rift";
import "./points.css";
import { PlayerWeek } from "./PointsCard";
import { RiftBoard } from "./PointsRift";
import { Leagues, WeekSeries, YourWeek } from "./PointsSide";
import { Bench, Lineup, Squad } from "./PointsTeam";
import type { PointsData } from "./types";
import { hitLines, liveGame, shortView, WORDS } from "./words";

/**
 * The head's right side (What binds 1): Average, a dash before anyone scores; Highest ›, that manager's team for the week;
 * Perfect score, which is not a link; then the week's total, bare on the region's backdrop, with `Final` or `Not final`
 * beside it and, in a week with a points hit, what its extra transfers took.
 */
function Figures({ data }: { data: PointsData }) {
  const highest = (
    <>
      {data.highest?.by ? <GoWord>{WORDS.highest}</GoWord> : <span>{WORDS.highest}</span>}{" "}
      <b className="num">{data.highest === null ? NONE : pointsOf(data.highest.points)}</b>
    </>
  );
  return (
    <div className="points__figures">
      <div className="points__facts">
        <p className="points__fact">
          <span>{WORDS.average}</span> <b className="num">{data.average ?? NONE}</b>
        </p>
        {data.highest?.by ? (
          <GoLink go={managerWeekGo(data.highest.by, data.weekNumber)} className="points__fact">
            {highest}
          </GoLink>
        ) : (
          <p className="points__fact">{highest}</p>
        )}
        <p className="points__fact">
          <span>{WORDS.perfect}</span> <b className="num">{data.perfect === null ? NONE : pointsOf(data.perfect)}</b>
        </p>
      </div>
      <div className="points__total">
        <Backdrop className="points__backdrop" />
        <b className="points__total-figure display-face num">{pointsOf(data.total)}</b>
        <div className="points__state">
          <FinalTag chip final={data.final} />
          {data.hit && (
            <p className="points__hit num">
              {hitLines(data.hit.points, data.hit.transfers).map((line) => (
                <span key={line}>{line} </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** `Rift view | List view`, Pick Team's switch; `Rift | List` on a phone (What binds 17). */
function Views({ view, onChoose }: { view: BoardView; onChoose: (view: BoardView) => void }) {
  const phone = usePhone();
  const options = BOARD_VIEWS.map(({ value, label }) => ({ value, label: phone ? shortView(label) : label }));
  return (
    <span className="points__views">
      <ViewToggle filled label={WORDS.view} options={options} chosen={view} onChoose={onChoose} />
    </span>
  );
}

/** The live game, with Watch ›: bare on the lineup's band, a chip in a phone's head (What binds 24). */
const LiveGame = ({ live, band = false }: { live: NonNullable<PointsData["live"]>; band?: boolean }) => (
  <span className={cx("points__live", band && "points__live--band")}>
    <LiveMark bare={band} />
    <b>{liveGame(live.home, live.away, live.game)}</b>
    <ArrowLink go={{ to: PATHS.live }}>{WORDS.watch}</ArrowLink>
  </span>
);

/**
 * Points (docs/design/approved/points/), Pick Team's shape: a one-row head with the week's total; at the left the lineup,
 * on the Rift with the bench beside it or as a row of seven slots with the bench under it, then the week's series and
 * Your week; at the right the tapped player's week, the Captain's before any tap, then Leagues with your Overall. On a
 * phone his week is straight under the Rift, or under his own row in List view, where every row arrives closed. A week
 * with no team saved for its split scored zero: the slots stand empty (spec/03).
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
  const title = lineupTitle(data.weekNumber);
  const onBand = !phone && data.live && <LiveGame live={data.live} band />;
  return (
    <PageFrame screen="points" active="points" account={data.team} seriesLive={data.live !== undefined}>
      <header className="points__head">
        <h1>{WORDS.title}</h1>
        <WeekStep quiet prev={data.week.prev} next={data.week.next} className="points__step">
          <h2 className="points__week-name display-face">
            {weekLines(data.week.label).map((line, i, lines) => (
              <span key={line} className={i < lines.length - 1 ? "points__week-of" : undefined}>
                {line}{" "}
              </span>
            ))}
          </h2>
        </WeekStep>
        <Views view={view} onChoose={chooseView} />
        <Figures data={data} />
        {phone && data.live && <LiveGame live={data.live} />}
      </header>
      <div className={cx("page-frame__body points__work", rift && "points__work--rift")}>
        <div className="points__stage">
          <div className="points__lineup">
            {squad.length === 0 ? (
              <EmptySquad list title={title} />
            ) : rift ? (
              <>
                {!phone && (
                  <SectionHead band className="points__lineup-band">
                    {title} {onBand}
                  </SectionHead>
                )}
                <RiftBoard starters={data.starters} bench={data.bench} tapped={shown?.name} onTap={setOpen} />
              </>
            ) : !phone ? (
              <Squad title={title} after={onBand} starters={data.starters} bench={data.bench} {...team} />
            ) : (
              <>
                <Lineup title={title} after={onBand} starters={data.starters} {...team} />
                <Bench bench={data.bench} {...team} />
              </>
            )}
          </div>
          {data.series.length > 0 && <WeekSeries week={data.weekNumber} series={data.series} />}
          {data.yourWeek.length > 0 && <YourWeek picks={data.yourWeek} />}
        </div>
        <SquadSide className="points__side">
          {shown && <PlayerWeek key={shown.name} player={shown} />}
          <Leagues overall={data.overall} overallSplit={data.overallSplit} tierGaps={data.tierGaps} leagues={data.leagues} earlier={data.week.next !== undefined} />
        </SquadSide>
      </div>
    </PageFrame>
  );
}

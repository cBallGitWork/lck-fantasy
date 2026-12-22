import type { ReactNode } from "react";
import { against, Cake, cx, faceOff, Modal, money, oneDecimal, pct, perGame, Placeholder, placeOf, pointsOf, PriceMove, signed, Tag, TeamCode, VERSUS } from "../../parts";
import { ROLE_NAME } from "../../rift";
import { better, type Side } from "./rules";
import type { ComparePlayer, NextSeries, PastSeries } from "./fixtures";
import { compareOne, rankedAmong, seriesWhen, WORDS } from "./words";
import "./compare.css";

/** One side's lower third: portrait, role and team, name and hangul; Change › under the second player, `backOnChange` as below. */
function Face({ player, right, onChange, backOnChange }: { player: ComparePlayer; right?: boolean; onChange?: () => void; backOnChange?: boolean }) {
  return (
    <div className={cx("compare__face", right && "compare__face--right")}>
      <span className="compare__portrait">
        <Placeholder word={WORDS.portrait} fill />
      </span>
      <div>
        <span className="compare__tag">
          <Tag>
            {ROLE_NAME[player.role]} · <TeamCode team={player.team} />
          </Tag>
        </span>
        <h2 className="compare__name">
          {player.name}
          <Cake name={player.name} />
          <span className="compare__hangul" lang="ko">
            {player.hangul}
          </span>
        </h2>
        {onChange && (
          <button type="button" className="compare__go key-bare hover-line" autoFocus={backOnChange} onClick={onChange}>
            {WORDS.change}
          </button>
        )}
      </div>
    </div>
  );
}

/** The head: the two lower thirds facing each other across a `v`; the second empty until picked. */
function Faces({ left, right, onChange, backOnChange }: { left: ComparePlayer; right: ComparePlayer | null; onChange?: () => void; backOnChange?: boolean }) {
  return (
    <div className="compare__faces">
      <Face player={left} />
      <span className="compare__v">{VERSUS}</span>
      {right ? <Face player={right} right onChange={onChange} backOnChange={backOnChange} /> : <span />}
    </div>
  );
}

/** A row of the top table: the left side's figure, the line's name, the right side's figure; the better bold. */
function Row({ label, left, right, mark = null, kind }: { label: string; left: ReactNode; right: ReactNode; mark?: Side; kind?: "big" | "strip" }) {
  return (
    <tr className={cx(kind && `compare__row--${kind}`)}>
      <td className={cx("compare__left", mark === "left" && "compare__better")}>{left}</td>
      <td className="compare__label">{label}</td>
      <td className={cx("compare__right", mark === "right" && "compare__better")}>{right}</td>
    </tr>
  );
}

function Price({ player }: { player: ComparePlayer }) {
  return (
    <>
      {money(player.priceM)}
      {player.riseM !== undefined && <PriceMove money={player.riseM} className="compare__move" />}
    </>
  );
}

function Season({ player }: { player: ComparePlayer }) {
  const { points, rank, among } = player.season;
  return (
    <>
      {pointsOf(points)}
      <small className="compare__rank">
        {placeOf(rank, rankedAmong(among, player.role))}
      </small>
    </>
  );
}

/** The last 3 series, as the card's strip: when, points, opponent. */
function Past({ series }: { series: PastSeries[] }) {
  return (
    <span className="compare__strip">
      {series.map((s) => (
        <span key={s.week + s.day + s.opponent} className="compare__series">
          {seriesWhen(s.week, s.day)}
          <b className="compare__series-points">{pointsOf(s.points)}</b>
          {against([s.opponent])}
        </span>
      ))}
    </span>
  );
}

/** The next 3 series: when and opponent, the first in `--text`. */
function Next({ series }: { series: NextSeries[] }) {
  return (
    <span className="compare__strip">
      {series.map((s, i) => (
        <span key={s.week + s.day + s.opponent} className="compare__series">
          {seriesWhen(s.week, s.day)}
          <em className={cx("compare__series-opp", i === 0 && "compare__series-opp--first")}>{against([s.opponent])}</em>
        </span>
      ))}
    </span>
  );
}

/**
 * Two players, or two coaches, side by side: Season, Form, Price, Owned, Last 3 and Next 3, then
 * each scoring line's total, per game and points, mirrored so the points sit by the line's name.
 * Only Season, Form and line points are marked; there is no overall verdict.
 */
export function HeadToHead({ left, right }: { left: ComparePlayer; right: ComparePlayer }) {
  return (
    <div className="compare__body">
      <table className="compare__top">
        <colgroup>
          <col />
          <col className="compare__label-col" />
          <col />
        </colgroup>
        <tbody>
          <Row label={WORDS.season} kind="big" left={<Season player={left} />} right={<Season player={right} />} mark={better(left.season.points, right.season.points)} />
          <Row label={WORDS.form} left={oneDecimal(left.form)} right={oneDecimal(right.form)} mark={better(left.form, right.form)} />
          <Row label={WORDS.price} left={<Price player={left} />} right={<Price player={right} />} />
          <Row label={WORDS.owned} left={pct(left.ownedPct)} right={pct(right.ownedPct)} />
          <Row label={WORDS.last3} kind="strip" left={<Past series={left.last3} />} right={<Past series={right.last3} />} />
          <Row label={WORDS.next3} kind="strip" left={<Next series={left.next3} />} right={<Next series={right.next3} />} />
        </tbody>
      </table>
      <table className="compare__lines">
        <colgroup>
          <col />
          <col className="compare__per-game-col" />
          <col className="compare__points-col" />
          <col className="compare__label-col" />
          <col className="compare__points-col" />
          <col className="compare__per-game-col" />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th className="compare__left">{WORDS.total}</th>
            <th className="compare__left">{WORDS.perGame}</th>
            <th className="compare__left">{WORDS.pts}</th>
            <th />
            <th className="compare__right">{WORDS.pts}</th>
            <th className="compare__right">{WORDS.perGame}</th>
            <th className="compare__right">{WORDS.total}</th>
          </tr>
        </thead>
        <tbody>
          {left.lines.map((line, i) => {
            const other = right.lines[i];
            if (!other || other.line !== line.line) throw new Error(`Compare: ${right.name} has no ${line.line} line`);
            const mark = better(line.points, other.points);
            return (
              <tr key={line.line}>
                <td className="compare__left">{line.total}</td>
                <td className="compare__left">{line.series ? "" : perGame(line.total, left.games)}</td>
                <td className={cx("compare__left", mark === "left" && "compare__better")}>{signed(line.points)}</td>
                <td className="compare__label">{line.line}</td>
                <td className={cx("compare__right", mark === "right" && "compare__better")}>{signed(other.points)}</td>
                <td className="compare__right">{other.series ? "" : perGame(other.total, right.games)}</td>
                <td className="compare__right">{other.total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Compare, as a card over the card it opened from: the faces, then the head-to-head or the search. ✕ closes back to the card. */
export function CompareSheet({
  left,
  right,
  onChange,
  backOnChange,
  onClose,
  children,
}: {
  left: ComparePlayer;
  right: ComparePlayer | null;
  onChange?: () => void;
  /** A player was just picked: focus goes back to Change ›, the key that opened the search. */
  backOnChange?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal kind="card" title={right ? faceOff(left.name, right.name) : compareOne(left.name)} onClose={onClose}>
      <div className="compare">
        <Faces left={left} right={right} onChange={onChange} backOnChange={backOnChange} />
        {children}
      </div>
    </Modal>
  );
}

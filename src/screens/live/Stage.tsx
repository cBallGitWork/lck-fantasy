import { Fragment } from "react";
import { countdownFigures, DOT, TeamCode, cx, FinalTag, Kit, LiveTag, Menu, score as scoreText, Time, VERSUS } from "../../parts";
import { streamLabel } from "../../fixtures/streams";
import { StreamLabel } from "../home/StreamLabel";
import type { FinalBug, LiveBug, NextSeries, Picker } from "./types";
import { WORDS } from "./words";

/** The chips the picture draws before `More ▾`. */
const CHIP_ROWS = 6;

/**
 * One chip per stream up to the picture's six; the one you're watching filled, those not live dashed,
 * greyed and not pickable (spec/12, Live). More ▾, only when there are more, lists the rest with their channels.
 */
export function StreamPicker({ streams, picked, onPick }: Picker) {
  const more = streams.slice(CHIP_ROWS);
  return (
    <div className="live__picker">
      {streams.slice(0, CHIP_ROWS).map((s) => (
        <button
          key={s.id}
          type="button"
          className={cx("live__chip", s.id === picked && s.live && "live__chip--on", !s.live && "live__chip--off")}
          aria-pressed={s.id === picked}
          disabled={!s.live}
          onClick={() => onPick(s.id)}
        >
          <StreamLabel stream={s} />
          <small className="live__chip-platform">{s.platform}</small>
        </button>
      ))}
      {more.length > 0 && (
        <Menu
          label={WORDS.more}
          className="live__chip"
          items={more.map((s) => ({ label: `${streamLabel(s)}${DOT}${s.platform}${DOT}${s.channel}`, onChoose: () => onPick(s.id), off: !s.live }))}
        />
      )}
    </div>
  );
}

function Score({ home, away, score }: { home: string; away: string; score: readonly [number, number] }) {
  return (
    <span className="live__bug-score">
      <span className="live__bug-team">
        <TeamCode team={home} />
      </span>
      <span className="live__bug-figure num">{scoreText(score)}</span>
      <span className="live__bug-team">
        <TeamCode team={away} />
      </span>
    </span>
  );
}

export function BugNow({ bug }: { bug: LiveBug }) {
  return (
    <>
      <Score {...bug} />
      <span className="live__bug-game">
        <b className="live__bug-state num">
          <LiveTag />
          {WORDS.game} {bug.game}
        </b>
        {[bug.format, bug.stage].filter(Boolean).join(DOT)}
      </span>
    </>
  );
}

export function BugFinal({ bug }: { bug: FinalBug }) {
  return (
    <>
      <Score {...bug} />
      <span className="live__bug-game">
        <b className="live__bug-state num">
          <FinalTag final={bug.final} />
          {WORDS.lastSeries}
        </b>
        {[bug.day, bug.format, bug.stage].filter(Boolean).join(DOT)}
      </span>
    </>
  );
}

export function Idle({ next }: { next: NextSeries }) {
  return (
    <div className="live__idle">
      <span className="live__idle-line">{[WORDS.next, next.day, next.stage, next.format].filter(Boolean).join(DOT)}</span>
      <div className="live__idle-teams">
        {next.home}
        <Kit team={next.home} size="roleIcon" />
        <span className="live__idle-v">{VERSUS}</span>
        <Kit team={next.away} size="roleIcon" />
        {next.away}
      </div>
      <span className="live__idle-line">
        <Time local={next.local} />
      </span>
      <div className="live__idle-count num">
        {countdownFigures(next.countdown).map(({ n, unit }) => (
          <Fragment key={unit}>
            {n}
            <small className="live__idle-unit">{unit}</small>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

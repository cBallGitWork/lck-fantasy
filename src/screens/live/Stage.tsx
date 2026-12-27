import { Fragment } from "react";
import { countdownFigures, Crest, cx, DOT, Menu, Time, VERSUS } from "../../parts";
import { channelOf, type Stream } from "../../fixtures/streams";
import { StreamEmbed } from "../home/StreamEmbed";
import type { LiveBug, NextSeries, Picker } from "./types";
import { bestOfLong, gameOf, languageOf, streamOf, WORDS } from "./words";

/** The chips the picture draws before `More ▾`. */
const CHIP_ROWS = 6;

/** A stream as its chip names it, its language in English: `LCK · Korean`. */
const nameOf = (s: Stream) => `${s.name}${DOT}${languageOf(s.lang)}`;

/** A stream in More's list: its name, platform and channel. */
const listed = (s: Stream) => `${nameOf(s)}${DOT}${s.platform}${DOT}${channelOf(s)}`;

/** The two teams of a series on the video's dark, a crest each side of `v`; one that would sink there sits on the pale disc (What binds 15). */
function Versus({ home, away }: { home: string; away: string }) {
  return (
    <div className="live__vs">
      <span>{home}</span>
      <Crest team={home} size="liveScreenCrest" onDark />
      <span className="live__v">{VERSUS}</span>
      <Crest team={away} size="liveScreenCrest" onDark />
      <span>{away}</span>
    </div>
  );
}

/** The picked stream, while it is live. */
export const playingOf = ({ streams, picked }: Picker): Stream | undefined => streams.find((s) => s.id === picked && s.live);

/** The stream (What binds 4), 16:9, with sound: the picked one plays; with no stream kept, a dark block with the series' two teams and the game stands for the video. */
export function Screen({ bug, stream }: { bug: LiveBug; stream?: Stream }) {
  if (stream)
    return (
      <div className="live__screen">
        <StreamEmbed stream={stream} muted={false} className="live__embed" />
      </div>
    );
  return (
    <div className="live__screen" role="img" aria-label={streamOf(bug.home, bug.away, bug.game)}>
      <Versus home={bug.home} away={bug.away} />
      <span className="live__label num">{gameOf(bug.game)}</span>
    </div>
  );
}

/** Nothing live (What binds 16): the stream's place shows the next series, its time in your zone and a countdown; empty once the season's last is over. */
export function NextScreen({ next }: { next?: NextSeries }) {
  return (
    <div className="live__screen">
      {next && (
        <>
          <span className="live__label">{[WORDS.next, next.day, next.stage, next.bestOf !== undefined && bestOfLong(next.bestOf)].filter(Boolean).join(DOT)}</span>
          <Versus home={next.home} away={next.away} />
          <span className="live__label">
            <Time local={next.local} sans />
          </span>
          <div className="live__count num">
            {countdownFigures(next.countdown).map(({ n, unit }) => (
              <Fragment key={unit}>
                {n}
                <small>{unit}</small>
              </Fragment>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * The picker (What binds 5 and 13): one chip per stream up to the picture's six, each with its name, language and
 * platform; the one you're watching bold with an ink line under it, one not live dashed, lowered, saying `Off` and
 * not pickable (spec/12, Live). More ▾ shows only when there are streams past the chips, and lists only those. On a
 * phone it is one row: the stream you're watching, and a More ▾ that holds every other stream.
 */
export function StreamPicker({ streams, picked, onPick }: Picker) {
  const chips = streams.slice(0, CHIP_ROWS);
  const past = streams.slice(CHIP_ROWS);
  // The stream you're watching keeps a chip on a phone, where it is the only one, even when More gave it.
  const shown = [...chips, ...past.filter((s) => s.id === picked)];
  const others = streams.filter((s) => s.id !== picked);
  const menu = (list: Stream[], where: "desk" | "phone") =>
    list.length > 0 && (
      <span className={`live__more live__more--${where}`}>
        <Menu label={WORDS.more} className="live__chip" items={list.map((s) => ({ label: listed(s), onChoose: () => onPick(s.id), off: !s.live }))} />
      </span>
    );
  return (
    <div className="live__picker" role="group" aria-label={WORDS.streams}>
      {shown.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className={cx("live__chip", s.id === picked && "live__chip--picked", s.id === picked && s.live && "live__chip--on", !s.live && "live__chip--off", i >= CHIP_ROWS && "live__chip--past")}
          aria-pressed={s.id === picked}
          disabled={!s.live}
          onClick={() => onPick(s.id)}
        >
          {nameOf(s)}
          <small>{s.platform}</small>
          {!s.live && <span className="live__off">{WORDS.off}</span>}
        </button>
      ))}
      {menu(past, "desk")}
      {menu(others, "phone")}
    </div>
  );
}

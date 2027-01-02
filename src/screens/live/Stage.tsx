import { Backdrop, bestOfWords, CountdownFigures, countdownText, Crest, cx, DOT, GoLink, Menu, score as scoreText, SectionHead, SeriesMirror, TAG_WORD, Time, VERSUS, wonBy, type MirrorSeries, type SeriesRow } from "../../parts";
import { channelOf, streamLabel, type Stream } from "../../fixtures/streams";
import { seriesGo } from "../../paths";
import { StreamEmbed } from "../home/StreamEmbed";
import type { LiveBug, NextSeries, Picker } from "./types";
import { alsoOn, gameOf, streamOf, WORDS } from "./words";

/** The chips the picture draws before `More ▾`. */
const CHIP_ROWS = 6;

/** A stream in More's list: its name, platform and channel. */
const listed = (s: Stream) => `${streamLabel(s)}${DOT}${s.platform}${DOT}${channelOf(s)}`;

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
      <div className="live__screen on-plate">
        <StreamEmbed stream={stream} muted={false} className="live__embed" />
      </div>
    );
  return (
    <div className="live__screen on-plate" role="img" aria-label={streamOf(bug.home, bug.away, bug.game)}>
      <Versus home={bug.home} away={bug.away} />
      <span className="live__label caps-label num">{gameOf(bug.game)}</span>
    </div>
  );
}

/** One side of the next series: its crest at the outer end, its code. */
const NextSide = ({ team }: { team: string }) => (
  <span className="live__next-side display-face">
    <Crest team={team} size="liveNextCrest" /> <b>{team}</b>
  </span>
);

/** Nothing live (What binds 16): in the stream's place the next series, its day, your time and its length over the two teams, the countdown between them on the region's backdrop. All of it opens the series' page, as the rows under it do. */
export function NextScreen({ next }: { next: NextSeries }) {
  return (
    <GoLink go={seriesGo(next.id)} className="live__next">
      <p className="live__when hover-line">
        {next.day} <Time local={next.local} sans />
        {next.bestOf !== undefined && `${DOT}${bestOfWords(next.bestOf)}`}
      </p>
      <div className="live__next-sides">
        <NextSide team={next.home} />
        <div className="live__next-count">
          <Backdrop className="live__next-backdrop" centred />
          <CountdownFigures words={countdownText(next.countdown)} className="live__count" />
        </div>
        <NextSide team={next.away} />
      </div>
    </GoLink>
  );
}

/** Under the picker with nothing live: that day's other series, then the week's last two played. */
export function OtherSeries({ next, last }: { next?: NextSeries; last: readonly SeriesRow[] }) {
  return (
    <div className="live__others">
      {next && next.also.length > 0 && (
        <section>
          <SectionHead band>{alsoOn(next.today, next.day)}</SectionHead>
          <SeriesMirror dated series={next.also} />
        </section>
      )}
      {last.length > 0 && (
        <section>
          <SectionHead band>{WORDS.lastSeries}</SectionHead>
          <SeriesMirror dated series={last.map(endedRow)} />
        </section>
      )}
    </div>
  );
}

/** A series played: its score, the loser quiet, `Final` once its points no longer move. */
function endedRow({ score: games, state, ...row }: SeriesRow): MirrorSeries {
  const won = games && wonBy(games);
  return { ...row, result: games && scoreText(games), ...(won !== undefined && { lost: won ? ("away" as const) : ("home" as const) }), note: state === "final" ? TAG_WORD.final : TAG_WORD.notFinal };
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
          {streamLabel(s)}
          <small>{s.platform}</small>
          {!s.live && <span className="live__off">{WORDS.off}</span>}
        </button>
      ))}
      {menu(past, "desk")}
      {menu(others, "phone")}
    </div>
  );
}

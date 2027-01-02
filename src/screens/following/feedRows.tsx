import { useState } from "react";
import { BuffIcon, CaptainMark, CHEER_LABEL, CHEER_WORD, CheerMark, Crest, cx, Deadline, FinalTag, GoLink, hitPts, OutlinedKey, PlayerName, pointsOf, score, SectionHead, ShirtTile, signed, Strip, Time, usePhone, weekOfSeason } from "../../parts";
import { seriesGo, type Go } from "../../paths";
import { bigCaptainOf, captainNote, gainSoFar, keyedRows, SWAPS_SHOWN, weekRows, type DeadlineItem, type FeedItem, type FeedWeek, type FollowingData, type SeriesItem, type SeriesPlayer, type Swap } from "./feed";
import { Who } from "./Who";
import { more, named, sent, showLabel, transferCount, WORDS } from "./words";

/** A gameweek of the feed (What binds 1 and 5): its head and state; its series rows; then its deadline, once, over its deadline rows. */
export function Week({ week, data, onCheer }: { week: FeedWeek; data: FollowingData; onCheer: (id: string) => void }) {
  const { series, deadline } = weekRows(week);
  // The state is the week's you can still cheer or jeer; an older week has none.
  const state = week.notFinal || week.cheerable;
  const keyed = keyedRows(week);
  const key = (item: FeedItem) => (keyed.has(item.id) ? <CheerKey item={item} data={data} onCheer={onCheer} /> : null);
  // A week with no row left has no head either.
  if (series.length === 0 && deadline.length === 0) return null;
  return (
    <section className="following__week">
      <SectionHead band note={state ? <FinalTag final={!week.notFinal} chip /> : undefined}>
        {weekOfSeason(week.week)}
      </SectionHead>
      {series.map((item) => (
        <SeriesRow key={item.id} item={item} multiplier={data.captainMultiplier} cheerKey={key(item)} />
      ))}
      {week.deadline && deadline.length > 0 && (
        <Strip className="following__strip">
          <b>{WORDS.transfers}</b> <Deadline {...week.deadline} />
        </Strip>
      )}
      {deadline.map((item) => (
        <DeadlineRow key={item.id} item={item} cheerKey={key(item)} />
      ))}
    </section>
  );
}

/**
 * A series row (What binds 3, 4 and 14): the manager leads it, the series small under them as crest, code, score, crest,
 * code, its link to its page, and when it ended; their points in it, big, then the key; then their players in role order, each on his shirt,
 * a big Captain first on a row of his own.
 */
function SeriesRow({ item, multiplier, cheerKey }: { item: SeriesItem; multiplier: number; cheerKey: React.ReactNode }) {
  const big = bigCaptainOf(item);
  const rest = item.players.filter((p) => p !== big);
  return (
    <article className="following__item following__item--series">
      <div className="following__lead">
        <Who manager={item.manager} fan />
        <div className="following__series">
          <GoLink go={seriesGo(item.seriesId)} className="following__sides hover-line hit-target">
            <Crest team={item.home} size="followingCrestSmall" />
            <span>{item.home}</span> <span className="following__score num">{score(item.score)}</span> <Crest team={item.away} size="followingCrestSmall" />
            <span>{item.away}</span>
          </GoLink>
          {item.ended && (
            <span className="following__when">
              {" "}
              {WORDS.ended} <Time {...item.ended} sans />
            </span>
          )}
        </div>
      </div>
      <div className="following__end">
        <div className="following__pts">
          <b className="num">{pointsOf(item.points)}</b> <span>{WORDS.pts}</span>
        </div>
        {cheerKey}
      </div>
      {big && <BigCaptain player={big} multiplier={multiplier} />}
      {rest.length > 0 && (
        <ul className="following__players">
          {rest.map((p) => (
            <Player key={p.name} player={p} multiplier={multiplier} />
          ))}
        </ul>
      )}
    </article>
  );
}

/** A player on his team's shirt: his team and name, then his points, the Captain's with his C and his sum; all of it opens his card. */
function Player({ player: p, multiplier }: { player: SeriesPlayer; multiplier: number }) {
  const sum = captainNote(p, multiplier);
  return (
    <li className="following__player">
      <ShirtTile team={p.team} size="row" className="following__tile" />
      <span className="following__player-words">
        <PlayerName team={p.team} id={p.id} name={p.name} go={p.go} className="following__player-name" classes={{ bar: "following__bar", name: "following__nick" }} />{" "}
        <span className="following__player-pts">
          {p.captain && (
            <>
              <CaptainMark size="fact" />{" "}
            </>
          )}
          <b className="num">{pointsOf(p.points)}</b>
          {sum && <span className="following__sum num"> {sum}</span>}
        </span>
      </span>
    </li>
  );
}

/** A big Captain (spec/14), on the lifted ground: his shirt, his C and his points bigger than the rest's; it opens his card. */
function BigCaptain({ player: p, multiplier }: { player: SeriesPlayer; multiplier: number }) {
  const sum = captainNote(p, multiplier);
  return (
    <div className="following__big">
      <ShirtTile team={p.team} size="row" className="following__tile following__tile--big" />
      <div className="following__big-words">
        <b className="following__big-name display-face">
          <CaptainMark size="state" unread /> {WORDS.bigCaptain}
        </b>{" "}
        <PlayerName team={p.team} id={p.id} name={p.name} go={p.go} className="following__big-player" classes={{ bar: "following__bar", name: "following__big-nick" }} />
      </div>{" "}
      <div className="following__big-pts">
        <b className="num">{pointsOf(p.points)}</b>
        {sum && <span className="following__sum num"> {sum}</span>}
      </div>
    </div>
  );
}

/** A gain so far on its chip (What binds 6): green for a gain, red for a loss, 0 plain, in both regions. */
function Gain({ soFar }: { soFar: number }) {
  return <span className={cx("following__chip num", soFar > 0 && "following__chip--up", soFar < 0 && "following__chip--down")}>{signed(soFar)}</span>;
}

/** One player of a swap: his shirt, his team and his name, which open his card. */
function Side({ team, id, name, go }: { team: string; id?: string; name: string; go: Go }) {
  return (
    <span className="following__swap-side">
      <ShirtTile team={team} size="row" className="following__tile following__tile--swap" />
      <PlayerName team={team} id={id} name={name} go={go} className="following__swap-name" classes={{ bar: "following__bar", name: "following__swap-nick" }} />
    </span>
  );
}

/** A swap: out for in, with its gain so far. */
function SwapRow({ swap: s }: { swap: Swap }) {
  return (
    <li className="following__swap">
      <Side team={s.teams.out} id={s.ids?.out} name={s.out} go={s.go.out} />{" "}
      <span className="following__for" role="img" aria-label={WORDS.swapFor}>
        →
      </span>{" "}
      <Side team={s.teams.in} id={s.ids?.in} name={s.in} go={s.go.in} /> <Gain soFar={s.soFar} />
    </li>
  );
}

/**
 * A deadline row (What binds 6 and 15): the manager; how many transfers, the buff as its icon and name, the points taken,
 * and what the swaps have gained so far; then the swaps. Three show and the rest open from `+ 2 more ›`; on a phone none
 * do until `Show`.
 */
function DeadlineRow({ item, cheerKey }: { item: DeadlineItem; cheerKey: React.ReactNode }) {
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const shown = open ? item.swaps : item.swaps.slice(0, phone ? 0 : SWAPS_SHOWN);
  const hidden = item.swaps.length - shown.length;
  const shows = phone && item.swaps.length > 0;
  return (
    <article className="following__item following__item--deadline">
      <div className="following__lead">
        <Who manager={item.manager} fan />
        <div className="following__moves">
          <span>{transferCount(item.transfers)}</span>{" "}
          {item.buff && (
            <span className="following__buff">
              <BuffIcon effect={item.buff.effect} className="following__buff-icon" />
              {item.buff.name}
            </span>
          )}{" "}
          {item.hit ? (
            <span className="following__chip following__chip--down num">
              {hitPts(item.hit)} {WORDS.hit}
            </span>
          ) : null}{" "}
          {item.swaps.length > 0 && (
            <span className="following__gained">
              <Gain soFar={gainSoFar(item)} /> {WORDS.soFar}
            </span>
          )}
        </div>
      </div>
      {(cheerKey || shows) && (
        <div className="following__end">
          {cheerKey}
          {shows && (
            <OutlinedKey className="following__key following__key--show" expanded={open} label={showLabel(open, item.manager.team)} onClick={() => setOpen(!open)}>
              {open ? WORDS.hide : WORDS.show}
            </OutlinedKey>
          )}
        </div>
      )}
      {(shown.length > 0 || (hidden > 0 && !phone)) && (
        <ul className="following__swaps">
          {shown.map((s) => (
            <SwapRow key={s.out} swap={s} />
          ))}
          {hidden > 0 && !phone && (
            <li className="following__more-row">
              <button type="button" className="following__more arrow-link key-bare hit-target" onClick={() => setOpen(true)}>
                {more(hidden)}
              </button>
            </li>
          )}
        </ul>
      )}
    </article>
  );
}

/** A manager's key (What binds 8), on their newest row of a week you can still cheer or jeer: `Cheer / Jeer`, outlined, a thumb at each end; once sent, the grey off key saying which went. */
function CheerKey({ item, data, onCheer }: { item: FeedItem; data: FollowingData; onCheer: (id: string) => void }) {
  const kind = data.sent[item.manager.id];
  if (kind) {
    return (
      <OutlinedKey className="following__key" disabledReason="">
        <CheerMark kind={kind} /> {sent(CHEER_WORD[kind])}
      </OutlinedKey>
    );
  }
  return (
    <OutlinedKey className="following__key" label={named(CHEER_LABEL, item.manager.team)} onClick={() => onCheer(item.manager.id)}>
      <CheerMark kind="cheer" /> {WORDS.cheerKey} <CheerMark kind="jeer" />
    </OutlinedKey>
  );
}

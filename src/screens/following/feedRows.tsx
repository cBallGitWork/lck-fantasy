import { useState } from "react";
import { BuffIcon, CaptainMark, CHEER_LABEL, CHEER_WORD, Crest, cx, Deadline, FinalTag, hitPts, OutlinedKey, PlayerName, pointsOf, score, SectionHead, signed, Strip, Time, usePhone, weekOfSeason } from "../../parts";
import { captainNote, SWAPS_SHOWN, weekRows, type DeadlineItem, type FeedItem, type FeedWeek, type FollowingData, type SeriesItem } from "./feed";
import { Who } from "./Who";
import { more, named, sent, transfersWord, WORDS } from "./words";

/** A gameweek of the feed (What binds 1 and 5): its head and state; its series rows; then its deadline, once, over its deadline rows. */
export function Week({ week, data, onCheer }: { week: FeedWeek; data: FollowingData; onCheer: (id: string) => void }) {
  const { series, deadline } = weekRows(week);
  // The state is the week's you can still cheer or jeer; an older week has none.
  const state = week.notFinal || week.cheerable;
  const key = (item: FeedItem) => <CheerKey item={item} week={week} data={data} onCheer={onCheer} />;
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
          <Deadline {...week.deadline} />
        </Strip>
      )}
      {deadline.map((item) => (
        <DeadlineRow key={item.id} item={item} cheerKey={key(item)} />
      ))}
    </section>
  );
}

/**
 * A series row (What binds 3, 4 and 14): the series as crest, code, score, crest, code, and when it ended; the manager;
 * their players in role order, the Captain with his C and his sum once by his total; their points in it; the key.
 */
function SeriesRow({ item, multiplier, cheerKey }: { item: SeriesItem; multiplier: number; cheerKey: React.ReactNode }) {
  const crest = usePhone() ? "crestDock" : "crestBand";
  return (
    <article className="following__item following__item--series">
      <div className="following__series">
        <Crest team={item.home} size={crest} />
        <span>{item.home}</span> <span className="following__score num">{score(item.score)}</span> <Crest team={item.away} size={crest} />
        <span>{item.away}</span>
      </div>
      {item.ended && (
        <div className="following__when">
          {WORDS.ended} <Time {...item.ended} sans />
        </div>
      )}
      <Who manager={item.manager} />
      <div className="following__pts">
        <b className="num">{pointsOf(item.points)}</b> <span>{WORDS.pts}</span>
      </div>
      <ul className="following__players">
        {item.players.map((p) => {
          const sum = captainNote(p, multiplier);
          return (
            <li key={p.name}>
              <PlayerName team={p.team} id={p.id} name={p.name} phoneSmall />
              {p.captain && (
                <>
                  {" "}
                  <CaptainMark size="fact" />
                </>
              )}{" "}
              <b className="num">{pointsOf(p.points)}</b>
              {sum && <span className="following__sum num"> {sum}</span>}
            </li>
          );
        })}
        {item.bigCaptain && <li className="following__label caps-label">{WORDS.bigCaptain}</li>}
      </ul>
      {cheerKey}
    </article>
  );
}

/** A swap's gain so far on its chip (What binds 6): green for a gain, red for a loss, 0 plain, in both regions. */
function Gain({ soFar }: { soFar: number }) {
  return <span className={cx("following__chip num", soFar > 0 && "following__chip--up", soFar < 0 && "following__chip--down")}>{signed(soFar)}</span>;
}

/**
 * A deadline row (What binds 6 and 15): the transfers as a figure; under it the buff as its icon and name, or the
 * points taken on a chip; the manager; each swap, out for in, with its gain so far. Three swaps show; the rest open
 * from `+ 2 more ›`.
 */
function DeadlineRow({ item, cheerKey }: { item: DeadlineItem; cheerKey: React.ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = all ? item.swaps : item.swaps.slice(0, SWAPS_SHOWN);
  const hidden = item.swaps.length - shown.length;
  return (
    <article className="following__item following__item--deadline">
      <div className="following__transfers">
        <b className="num">{item.transfers}</b> <span>{transfersWord(item.transfers)}</span>
      </div>
      {(item.buff || item.hit) && (
        <div className="following__moves">
          {item.buff && (
            <span className="following__buff">
              <span className="following__buff-box">
                <BuffIcon effect={item.buff.effect} className="following__buff-icon" />
              </span>
              <b>{item.buff.name}</b>
            </span>
          )}{" "}
          {item.hit ? (
            <span className="following__hit">
              <span className="following__chip following__chip--down num">{hitPts(item.hit)}</span> {WORDS.hit}
            </span>
          ) : null}
        </div>
      )}
      <Who manager={item.manager} />
      {shown.length > 0 && (
        <ul className="following__swaps">
          <li className="following__swaps-head">
            <span className="following__label caps-label">{WORDS.gainSoFar}</span>
          </li>
          {shown.map((s) => (
            <li key={s.out}>
              <PlayerName team={s.teams.out} id={s.ids?.out} name={s.out} phoneSmall />{" "}
              <span className="following__for" role="img" aria-label={WORDS.swapFor}>
                →
              </span>{" "}
              <PlayerName team={s.teams.in} id={s.ids?.in} name={s.in} phoneSmall /> <Gain soFar={s.soFar} />
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <button type="button" className="following__more key-bare hover-line" onClick={() => setAll(true)}>
          {more(hidden)}
        </button>
      )}
      {cheerKey}
    </article>
  );
}

/**
 * A row's key (What binds 8): `Cheer / Jeer ›`, outlined, on a row of a week you can still cheer or jeer; once sent,
 * the grey off key saying which went, on every row of that manager. An older week's row has none.
 */
function CheerKey({ item, week, data, onCheer }: { item: FeedItem; week: FeedWeek; data: FollowingData; onCheer: (id: string) => void }) {
  if (!week.cheerable) return null;
  const kind = data.sent[item.manager.id];
  return (
    <div className="following__act">
      {kind ? (
        <OutlinedKey className="following__key" disabledReason="">
          {sent(CHEER_WORD[kind])}
        </OutlinedKey>
      ) : (
        <OutlinedKey className="following__key" label={named(CHEER_LABEL, item.manager.team)} onClick={() => onCheer(item.manager.id)}>
          {WORDS.cheerKey}
        </OutlinedKey>
      )}
    </div>
  );
}

import { useState } from "react";
import { ArrowLink, Backdrop, CHEER_WORD, CheerMark, CHEERS_RECEIVED, Crest, cx, Empty, OutlinedKey, PageFrame, SectionHead, Strip, useOnline, usePhone, weekName } from "../../parts";
import { PATHS } from "../../paths";
import type { FollowingData, Manager, ReceivedCheer } from "./feed";
import { Week } from "./feedRows";
import type { ListKind } from "./Lists";
import { Who } from "./Who";
import { cheersCount, named, ofCap, WORDS } from "./words";
import "./following.css";

interface FollowingActions {
  /** The signed-in team's name, for the top bar. */
  account: Parameters<typeof PageFrame>[0]["account"];
  onCheer: (managerId: string) => void;
  onAccept: (managerId: string) => void;
  onDecline: (managerId: string) => void;
  /** Cancel on a request you sent that is still waiting. */
  onCancel: (managerId: string) => void;
  /** A head's count opens its list; the route wires it. */
  onList?: (kind: ListKind) => void;
}

/**
 * The Following page (docs/design/approved/following/): the head, its right side the two counts, each opening its
 * list; the feed, the page's wide column; beside it Requests over Cheers and jeers. On a phone the way back, the
 * head, Requests as one row that opens, Cheers and jeers, then the feed; following no one yet, the way to someone first.
 */
export function FollowingView({ data, ...act }: { data: FollowingData } & FollowingActions) {
  const none = data.following.length === 0;
  const side = (
    <aside key="side" className="following__side">
      <Requests requests={data.requests} onAccept={act.onAccept} onDecline={act.onDecline} />
      <Received cheers={data.cheers} more={data.moreCheers} week={data.week} />
    </aside>
  );
  const feed = (
    <div key="feed" className="following__feed">
      {!none && data.feed.map((week) => <Week key={week.week} week={week} data={data} onCheer={act.onCheer} />)}
      {none && data.waiting.length === 0 && (
        <Empty title={WORDS.followNoOne}>
          <ArrowLink go={{ to: PATHS.leagues }}>{WORDS.findManagers}</ArrowLink>
        </Empty>
      )}
      {none && data.waiting.length > 0 && <Asked waiting={data.waiting} onCancel={act.onCancel} />}
    </div>
  );
  return (
    <PageFrame screen="following" account={act.account}>
      <header className="following__head">
        <h1 className="following__title">{WORDS.following}</h1>
        <div className="backdrop-box following__scene">
          <Backdrop className="following__backdrop" />
          <Counts data={data} onList={act.onList} />
        </div>
      </header>
      <div className={cx("following__work", none && "following__work--none")}>{none ? [feed, side] : [side, feed]}</div>
    </PageFrame>
  );
}

/** Following no one yet, the managers you've asked who haven't answered (spec/14), in the feed's place, each with Cancel. */
function Asked({ waiting, onCancel }: { waiting: Manager[]; onCancel: (managerId: string) => void }) {
  return (
    <section>
      <SectionHead band>{WORDS.requested}</SectionHead>
      {waiting.map((m) => (
        <div key={m.id} className="following__asked">
          <div className="following__lead">
            <Who manager={m} fan />
            <div className="following__asked-state">{WORDS.waiting}</div>
          </div>
          <OutlinedKey sends className="following__key following__key--cancel" label={named(WORDS.cancel, m.team)} onClick={() => onCancel(m.id)}>
            {WORDS.cancel}
          </OutlinedKey>
        </div>
      ))}
    </section>
  );
}

/** The head's two counts on the backdrop (What binds 2): `Following 3 of 50 ›` and `Followers 5 ›`, each a key to its list. */
function Counts({ data, onList }: { data: FollowingData; onList?: (kind: ListKind) => void }) {
  return (
    <span className="following__counts display-face num">
      <button type="button" className="following__count key-bare" onClick={() => onList?.("following")}>
        <span className="following__count-label caps-label">{WORDS.following}</span> {data.following.length} <span className="following__count-of">{ofCap(data.followCap)}</span> <Opens />
      </button>
      <button type="button" className="following__count key-bare" onClick={() => onList?.("followers")}>
        <span className="following__count-label caps-label">{WORDS.followers}</span> {data.followers.length} <Opens />
      </button>
    </span>
  );
}

/** A side head's count, beside its name. */
const Count = ({ n }: { n: number | string }) => <span className="following__note">{n}</span>;

/** The small arrow of a row or count that opens. */
const Opens = () => (
  <span className="following__opens" aria-hidden="true">
    ›
  </span>
);

/**
 * Requests with its count (What binds 9 and 13): each the manager, then Accept, outlined, and Decline, quiet. On a
 * phone it is one closed row that opens.
 */
function Requests({ requests, onAccept, onDecline }: { requests: Manager[]; onAccept: (id: string) => void; onDecline: (id: string) => void }) {
  const phone = usePhone();
  // Decline sends a change: off while the connection is down, as Accept is (spec/12).
  const online = useOnline();
  const [open, setOpen] = useState(false);
  return (
    <section className="following__requests">
      {phone ? (
        <SectionHead band>
          <button type="button" className="following__requests-key key-bare" aria-expanded={open} onClick={() => setOpen(!open)}>
            {WORDS.requests} <Count n={requests.length} /> <Opens />
          </button>
        </SectionHead>
      ) : (
        <SectionHead band note={<Count n={requests.length} />}>
          {WORDS.requests}
        </SectionHead>
      )}
      {(!phone || open) && (
        <>
          {requests.length === 0 && <Empty title={WORDS.noRequests} />}
          {requests.map((m) => (
            <div key={m.id} className="following__request">
              <div className="following__asker">
                {m.supports && <Crest team={m.supports} size="crestBand" />}
                <Who manager={m} />
              </div>
              <div className="following__request-keys">
                <OutlinedKey sends className="following__key" onClick={() => onAccept(m.id)} label={named(WORDS.accept, m.team)}>
                  {WORDS.accept}
                </OutlinedKey>
                <button type="button" className="following__quiet-key quiet-box key-bare" disabled={!online} aria-label={named(WORDS.decline, m.team)} onClick={() => onDecline(m.id)}>
                  {WORDS.decline}
                </button>
              </div>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

/** Cheers and jeers with its count and the week (What binds 9): each its thumb and word on a tile, green for a cheer and red for a jeer, the line beside it, then its sender. */
function Received({ cheers, more = false, week }: { cheers: ReceivedCheer[]; more?: boolean; week?: number }) {
  return (
    <section className="following__received">
      <SectionHead band note={<Count n={cheersCount(cheers.length, more)} />}>
        {CHEERS_RECEIVED}
      </SectionHead>
      {week !== undefined && <Strip className="following__strip">{weekName(week)}</Strip>}
      {cheers.length === 0 && <Empty title={WORDS.noCheers} />}
      {cheers.map((c) => (
        <div key={c.id} className="following__cheer">
          <span className={cx("following__kind", `following__kind--${c.kind}`)}>
            <CheerMark kind={c.kind} className="following__thumb" />
            {CHEER_WORD[c.kind]}
          </span>{" "}
          <div className="following__cheer-words">
            <b className="following__line">{c.text}</b>{" "}
            <span className="following__sender">
              {c.from.supports && <Crest team={c.from.supports} size="followingCrestSmall" />}
              <Who manager={c.from} />
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}

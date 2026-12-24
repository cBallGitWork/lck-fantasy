import { useState } from "react";
import { Backdrop, CHEER_WORD, CHEERS_RECEIVED, Empty, GoLink, OutlinedKey, PageFrame, SectionHead, weekName } from "../../parts";
import { SIGNED_IN } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import type { FollowingData, Manager, ReceivedCheer } from "./feed";
import { Week } from "./feedRows";
import type { ListKind } from "./Lists";
import { usePhone } from "./usePhone";
import { Who } from "./Who";
import { named, ofCap, WORDS } from "./words";
import "./following.css";

interface FollowingActions {
  onCheer: (managerId: string) => void;
  onAccept: (managerId: string) => void;
  onDecline: (managerId: string) => void;
  /** A head's count opens its list; the route wires it. */
  onList?: (kind: ListKind) => void;
}

/**
 * The Following page (docs/design/approved/following/): the head, its right side the two counts, each opening its
 * list; the feed, the page's wide column; beside it Requests over Cheers and jeers. On a phone the way back, the
 * head, Requests as one row that opens, Cheers and jeers, then the feed.
 */
export function FollowingView({ data, ...act }: { data: FollowingData } & FollowingActions) {
  return (
    <PageFrame screen="following" account={SIGNED_IN}>
      <GoLink go={{ to: PATHS.home }} className="following__back link-go">
        {WORDS.back}
      </GoLink>
      <header className="following__head">
        <h1 className="following__title">{WORDS.following}</h1>
        <div className="following__scene">
          <Backdrop className="following__backdrop" />
          <Counts data={data} onList={act.onList} />
        </div>
      </header>
      <div className="following__work">
        <aside className="following__side">
          <Requests requests={data.requests} onAccept={act.onAccept} onDecline={act.onDecline} />
          <Received cheers={data.cheers} week={data.week} />
        </aside>
        <div className="following__feed">
          {data.following.length === 0 ? <Empty title={WORDS.followNoOne} /> : data.feed.map((week) => <Week key={week.week} week={week} data={data} onCheer={act.onCheer} />)}
        </div>
      </div>
    </PageFrame>
  );
}

/** The head's two counts on the backdrop (What binds 2): `Following 3 of 50 ›` and `Followers 5 ›`, each a key to its list. */
function Counts({ data, onList }: { data: FollowingData; onList?: (kind: ListKind) => void }) {
  return (
    <span className="following__counts num">
      <button type="button" className="following__count key-bare" onClick={() => onList?.("following")}>
        <span className="following__count-label">{WORDS.following}</span> {data.following.length} <span className="following__count-of">{ofCap(data.followCap)}</span> <Opens />
      </button>
      <button type="button" className="following__count key-bare" onClick={() => onList?.("followers")}>
        <span className="following__count-label">{WORDS.followers}</span> {data.followers.length} <Opens />
      </button>
    </span>
  );
}

/** A side head's count, beside its name. */
const Count = ({ n }: { n: number }) => <span className="following__note">{n}</span>;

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
  const [open, setOpen] = useState(false);
  return (
    <section className="following__requests">
      {phone ? (
        <h2 className="section-head following__section following__requests-head">
          <button type="button" className="following__requests-key key-bare" aria-expanded={open} onClick={() => setOpen(!open)}>
            {WORDS.requests}{" "}
            <small className="section-head__note">
              <Count n={requests.length} />
            </small>{" "}
            <Opens />
          </button>
        </h2>
      ) : (
        <SectionHead className="following__section" note={<Count n={requests.length} />}>
          {WORDS.requests}
        </SectionHead>
      )}
      {(!phone || open) && (
        <>
          {requests.length === 0 && <Empty title={WORDS.noRequests} />}
          {requests.map((m) => (
            <div key={m.id} className="following__request">
              <Who manager={m} />
              <div className="following__request-keys">
                <OutlinedKey className="following__key" onClick={() => onAccept(m.id)} label={named(WORDS.accept, m.name)}>
                  {WORDS.accept}
                </OutlinedKey>
                <button type="button" className="following__quiet-key key-bare" aria-label={named(WORDS.decline, m.name)} onClick={() => onDecline(m.id)}>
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

/** Cheers and jeers with its count and the week (What binds 9): each a plain row, `Cheer` or `Jeer`, the line, then its sender. */
function Received({ cheers, week }: { cheers: ReceivedCheer[]; week: number }) {
  return (
    <section className="following__received">
      <SectionHead className="following__section following__section--close" note={<Count n={cheers.length} />}>
        {CHEERS_RECEIVED}
      </SectionHead>
      <p className="following__received-week">{weekName(week)}</p>
      {cheers.length === 0 && <Empty title={WORDS.noCheers} />}
      {cheers.map((c) => (
        <div key={c.id} className="following__cheer">
          <span className="following__label">{CHEER_WORD[c.kind]}</span> <b className="following__line">{c.text}</b> <Who manager={c.from} />
        </div>
      ))}
    </section>
  );
}

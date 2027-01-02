import type { ReactNode } from "react";
import {
  CaptainMark,
  CHEER_LABEL,
  CHEER_WORD,
  count,
  Crest,
  Empty,
  FactMark,
  FinalTag,
  FoldPanel,
  GoLink,
  ArrowLink,
  ListRow,
  NONE,
  NotFinalTag,
  ordinal,
  Panel,
  pct,
  pointsOf,
  SeriesMirror,
  SeriesResult,
  Strip,
  Tag,
  VERSUS,
  weekBeside,
  WeekStatus,
  type CheerKind,
  type MirrorStarter,
  type SeriesRow,
  ptsWord,
} from "../../parts";
import { leagueGo, managerWeekGo, PATHS, profileGo } from "../../paths";
import { ROLE_NAME, RoleIcon } from "../../rift";
import type { Doubt, FactKind, FeedItem, HomeIdleData, HomeLeague, HomeShared, HomeWeek, ManagersWeek, Named } from "./types";
import { Who } from "./who";
import { FACT_WORD, requestsWaiting, sentWord, seriesTitle, weekSoFar, WORDS } from "./words";

/**
 * The week that ended the split, in a block of its own between the splits (approved/between-splits/, Home); any other week stands in the head (`LastWeek`): titled with its week, Points › beside the title; the total as its large figure,
 * its tags under it (the buff on, then `Final` or `Not final`), Average at its left and Highest at its right, a dash
 * before anyone scores.
 */
export function WeekBlock({ week, now }: { week: HomeWeek; now: number }) {
  return (
    <Panel band title={weekBeside(week.week, now)} go={<ArrowLink go={{ to: PATHS.points }}>{WORDS.points}</ArrowLink>} className="home__block home__week">
      <WeekStatus className="home__status" average={week.average ?? NONE} highest={week.highest ?? NONE} go={week.highestBy ? managerWeekGo(week.highestBy, week.week) : undefined}>
        <b className="num">{pointsOf(week.points)}</b>
        <span className="home__status-tags">
          {week.buff && <Tag chip>{week.buff}</Tag>}
          <FinalTag final={week.final} chip />
        </span>
      </WeekStatus>
    </Panel>
  );
}

/** One of All managers' rows (What binds 7): the fact's mark, its word over the player, the figure at the right. */
function FactRow({ kind, who, children }: { kind: FactKind; who: Named; children: React.ReactNode }) {
  return (
    <div className="home__fact">
      <span className="home__fact-mark">{kind === "captained" ? <CaptainMark size="fact" unread /> : <FactMark kind={kind} />}</span>
      <span className="home__fact-word">{FACT_WORD[kind]}</span>
      <Who who={who} />
      <span className="home__fact-figure">{children}</span>
    </div>
  );
}

/**
 * All managers (What binds 7), the same for everyone: the last finished week's Star and Flop, each with points and
 * effective ownership, under a strip naming that week (its split too where `now`, the week Home is about, is in another), none until Week 1 is final; then Most captained as a share and
 * Most bought and Most sold as counts, each under the week it is of.
 */
export function AllManagers({ weeks, starFlop, now }: { weeks: ManagersWeek[]; starFlop?: HomeWeek["starFlop"]; now: number }) {
  const picks = starFlop ? [...starFlop.stars.map((pick) => ({ kind: "star" as const, pick })), ...starFlop.flops.map((pick) => ({ kind: "flop" as const, pick }))] : [];
  return (
    <Panel band title={WORDS.allManagers} className="home__block home__managers">
      {starFlop && (
        <div className="home__group" role="group" aria-label={weekBeside(starFlop.week, now)}>
          <Strip as="h3" className="caps-label">{weekBeside(starFlop.week, now)}</Strip>
          {picks.map(({ kind, pick }) => (
            <FactRow key={`${kind}-${pick.name}`} kind={kind} who={pick}>
              <span className="home__fact-two">
                <span>
                  <b className="num">{pointsOf(pick.points)}</b> {ptsWord(pick.points)}
                </span>
                <span>
                  <b className="num">{pct(pick.eoPct)}</b> {WORDS.ownedAfter}
                </span>
              </span>
            </FactRow>
          ))}
        </div>
      )}
      {weeks.map((w) => {
        const name = w.soFar ? weekSoFar(w.week) : weekBeside(w.week, now);
        return (
          <div key={w.week} className="home__group" role="group" aria-label={name}>
            <Strip as="h3" className="caps-label">{name}</Strip>
            {w.facts.map((f) => (
              <FactRow key={f.kind} kind={f.kind} who={f}>
                <b className="num">{f.kind === "captained" ? pct(f.value) : count(f.value)}</b>
              </FactRow>
            ))}
          </div>
        );
      })}
    </Panel>
  );
}

/** Your starters, as the series list marks them: the lineup's, with each one's news where he has any. */
type Starter = HomeIdleData["lineup"][number];

/** A starter's mark in one series: his role's icon, the Captain's C, and his news on the day it holds for. */
function starterIn(starter: Starter, series: SeriesRow, doubts: readonly Doubt[]): MirrorStarter {
  const role = starter.plays ?? starter.slot;
  const doubt = doubts.find((d) => d.name === starter.name && d.note === series.day);
  return {
    team: starter.team,
    name: starter.name,
    role: ROLE_NAME[role],
    icon: <RoleIcon role={role} solid unread />,
    ...(starter.mark === "C" && { captain: true }),
    ...(doubt && { news: doubt.flag }),
  };
}

/**
 * The week's series (What binds 10), mirrored about each one's time, or its score once it has one. `starters` are
 * your lineup's, where the series are its week's: each stands by his team in the series he plays. A phone starts it shut.
 */
export function WeekSeries({ week, rows, starters = [], doubts }: { week: number; rows: readonly SeriesRow[]; starters?: readonly Starter[]; doubts: readonly Doubt[] }) {
  const title = seriesTitle(week);
  return (
    <FoldPanel title={title} className="home__block home__series">
      <SeriesMirror
        series={rows.map((s) => ({
          id: s.id,
          day: s.day,
          local: s.local,
          home: s.home,
          away: s.away,
          ...(s.state !== "next" && s.score && { result: <SeriesResult s={s} /> }),
          starters: starters.filter((p) => p.team === s.home || p.team === s.away).map((p) => starterIn(p, s, doubts)),
        }))}
      />
    </FoldPanel>
  );
}

/** Each league's rank (`3rd`) and its move (What binds 8); Overall is left out, since the head shows it. */
export function Leagues({ leagues }: { leagues: HomeLeague[] }) {
  return (
    <Panel band title={WORDS.leagues} go={<ArrowLink go={{ to: PATHS.leagues }}>{WORDS.allLeagues}</ArrowLink>} className="home__block home__leagues">
      {leagues.map((l) => (
        <ListRow key={l.id} name={l.name} go={leagueGo(l.id)} figure={<span className="num">{l.rank === null ? NONE : ordinal(l.rank)}</span>} move={l.move} />
      ))}
    </Panel>
  );
}

/** The Following block's cheering: the cheer or jeer sent each manager this week, by manager id, and the key's action. */
export interface Cheering {
  sent?: Record<string, CheerKind>;
  /** `Cheer / Jeer ›` on a row: opens the picker (spec/14); with none, a row has no key. */
  onCheer?: (managerId: string) => void;
}

/** Home's cheering: the Following block's, and the picker while it is open. */
export type HomeCheering = Cheering & { sheet: ReactNode };

/** A series as a feed row names it, `GEN v KT`, each side with its crest. */
function Sides({ series }: { series: string }) {
  const sides = series.split(` ${VERSUS} `);
  return (
    <>
      {sides.map((team, i) => (
        <span key={team} className="home__feed-side">
          {i > 0 && <span className="home__feed-versus">{VERSUS} </span>}
          <Crest team={team} size="crestCell" />
          {team}{" "}
        </span>
      ))}
    </>
  );
}

/** One followed manager's row (What binds 11): his team's name, never his own (spec/08), the row its link to his page; under it the series and his points in it; `Cheer / Jeer ›`, or what was sent him this week. */
export function FeedRow({ item, sent, onCheer }: { item: FeedItem } & Cheering) {
  const already = sent?.[item.managerId];
  return (
    <div className="home__feed">
      <b className="home__feed-name">
        <GoLink go={profileGo(item.managerId)} className="row-link hover-line">{item.manager}</GoLink>
      </b>
      <span className="home__feed-series">
        <Sides series={item.series} />
        <b className="home__feed-points num">{pointsOf(item.points)}</b> <span className="home__feed-unit">{ptsWord(item.points)}</span>
      </span>
      {already ? (
        <span className="home__feed-key">{sentWord(CHEER_WORD[already])}</span>
      ) : (
        onCheer && (
          <button type="button" className="home__feed-key arrow-link key-bare hit-target" aria-label={`${CHEER_LABEL} ${item.manager}`} onClick={() => onCheer(item.managerId)}>
            {WORDS.cheer}
          </button>
        )
      )}
    </div>
  );
}

/** Following (What binds 11): the title, its week, Following ›; a row for each followed manager's series, or a short line with none.
 *  Always here, as nothing else opens the page, so requests to follow you are over the rows. No cheer or jeer received is shown here. */
export function Following({ following, followsNoOne, requests, now, sent, onCheer }: Pick<HomeShared, "following" | "followsNoOne" | "requests"> & { now: number } & Cheering) {
  return (
    <Panel
      band
      title={WORDS.following}
      sub={
        following && (
          <>
            {weekBeside(following.week, now)}
            {!following.final && (
              <>
                {" "}
                <NotFinalTag />
              </>
            )}
          </>
        )
      }
      go={<ArrowLink go={{ to: PATHS.following }}>{WORDS.following}</ArrowLink>}
      className="home__block home__following"
    >
      {requests > 0 && (
        <Strip>
          <ArrowLink go={{ to: PATHS.following }}>{requestsWaiting(requests)}</ArrowLink>
        </Strip>
      )}
      {following ? (
        following.items.map((item) => <FeedRow key={item.id} item={item} sent={sent} onCheer={following.cheerable ? onCheer : undefined} />)
      ) : (
        <Empty title={followsNoOne ? WORDS.followNoOne : WORDS.noSeries} />
      )}
    </Panel>
  );
}

import { Fragment } from "react";
import { count, cx, DOT, GoLink, Hint, HINTS, NONE, ordinal, OutlinedKey, plural, RankMove, tierName } from "../../parts";
import { leagueGo } from "../../paths";
import { capReason } from "./forms";
import "./LeagueList.css";
import { LeagueMark } from "./LeagueMark";
import type { LeagueSummary, PrivateCount, SplitRow } from "./types";
import { ofSize, privateCountLine, WORDS } from "./words";

/**
 * Every league you're in (approved/leagues/, What binds 11 to 13 and 17): a `General` bar, then Overall with your
 * tier, your rank in the split being played from the season's second, your country and your team; a `Private` bar, then your private leagues. Each row holds its mark, its name,
 * what it is out of, your rank and its move; the open one is marked as your row is in a table. The private leagues
 * scroll in place past eight, Create and Join, both outlined, staying in view below; at the cap both are off, with
 * the count and the reason under them, and Create is off with no week left to count from, its reason under them too
 * (spec/08). On a narrow
 * window a league is one line and ends in `›`.
 */
export function LeagueList({
  leagues,
  openId,
  split,
  privates,
  weeksLeft = true,
  onCreate,
  onJoin,
}: {
  leagues: LeagueSummary[];
  /** The league open beside the list; none on an address naming no league. */
  openId?: string;
  /** The split's own rank, a row under Overall's. */
  split?: SplitRow;
  privates: PrivateCount;
  /** Whether a week is left for a new league to count from. */
  weeksLeft?: boolean;
  onCreate: () => void;
  onJoin: () => void;
}) {
  const general = leagues.filter((league) => league.kind === "general");
  const mine = leagues.filter((league) => league.kind === "private");
  const atCap = capReason(privates.count, privates.cap);
  const off = atCap === undefined ? undefined : "";
  const row = (league: LeagueSummary) => {
    if (league.mark.kind !== "tier" || !split) return <ListRow key={league.id} league={league} open={league.id === openId} />;
    return (
      <Fragment key={league.id}>
        <ListRow league={league} open={league.id === openId && !split.open} onClick={split.onSeason} />
        <SplitListRow overall={league.name} split={split} />
      </Fragment>
    );
  };
  return (
    <section className="leagues__list">
      <h2 className="leagues__list-title display-face">{WORDS.yourLeagues}</h2>
      <nav aria-label={WORDS.yourLeagues}>
        <h3 className="leagues__list-sub">{WORDS.general}</h3>
        {general.map(row)}
        <h3 className="leagues__list-sub">{WORDS.private}</h3>
        <div className="leagues__list-scroll">{mine.length > 0 ? mine.map(row) : <p className="leagues__list-none">{WORDS.noneYet}</p>}</div>
      </nav>
      <div className="leagues__list-actions">
        <OutlinedKey tight onClick={onCreate} disabledReason={weeksLeft ? off : ""}>
          {WORDS.create}
        </OutlinedKey>
        <OutlinedKey tight onClick={onJoin} disabledReason={off}>
          {WORDS.join}
        </OutlinedKey>
      </div>
      {atCap ? (
        <p className="leagues__list-cap">
          {privateCountLine(privates.count, privates.cap)}
          <span>{atCap}</span>
        </p>
      ) : (
        !weeksLeft && <p className="leagues__list-cap">{WORDS.noWeeksLeft}</p>
      )}
    </section>
  );
}

/** A league's row: its mark and name, Overall's with your tier; your rank and its move; what it is out of. Before gameweek 1's first series is final, no rank (spec/08). */
function ListRow({ league, open, onClick }: { league: LeagueSummary; open: boolean; onClick?: () => void }) {
  const { mark, rank, size } = league;
  // Overall's tier carries its hover, as Home's does (spec/12, Words); the row is the key, so the link takes the tap.
  const name =
    mark.kind === "tier" ? (
      <>
        {league.name}
        {DOT}
        <Hint line={HINTS.tier} onKey>
          {tierName(mark.tier)}
        </Hint>
      </>
    ) : (
      // A private league's name is its maker's text: isolated, so a right-to-left mark in it turns nothing past it (LG-807).
      <bdi>{league.name}</bdi>
    );
  const isPrivate = league.kind === "private";
  const ranked = rank !== null;
  const unrankedOverall = !ranked && mark.kind === "tier";
  return (
    <GoLink go={leagueGo(league.id)} className={cx("leagues__list-row", open && "leagues__list-row--on")} current={open} onClick={onClick}>
      <span className="leagues__list-mark">
        <LeagueMark mark={mark} />
      </span>
      <span className="leagues__list-name">{name}</span>
      <b className="leagues__list-rank num">{unrankedOverall ? "" : !ranked ? NONE : ordinal(rank)}</b>
      <span className="leagues__list-move">{!unrankedOverall && <RankMove move={league.move} />}</span>
      {(isPrivate || ranked) && <small className="leagues__list-of num">{isPrivate ? plural(size, WORDS.manager) : ofSize(count(size))}</small>}
      {!open && (
        <span className="leagues__list-go" aria-hidden="true">
          ›
        </span>
      )}
    </GoLink>
  );
}

/** Your rank in a split of Overall's: a key, not a link, as its table is a tab of Overall's own address. */
function SplitListRow({ overall, split }: { overall: string; split: SplitRow }) {
  return (
    <button type="button" className={cx("leagues__list-row", split.open && "leagues__list-row--on")} aria-current={split.open ? "true" : undefined} onClick={split.onOpen}>
      <span className="leagues__list-mark" />
      <span className="leagues__list-name">
        {overall}
        {DOT}
        {split.name}
      </span>
      <b className="leagues__list-rank num">{ordinal(split.rank)}</b>
      <span className="leagues__list-move">
        <RankMove move={split.move} />
      </span>
      <small className="leagues__list-of num">{ofSize(count(split.size))}</small>
      {!split.open && (
        <span className="leagues__list-go" aria-hidden="true">
          ›
        </span>
      )}
    </button>
  );
}

import { ConvexError } from "convex/values";
import { useState } from "react";
import type { RosterPick, SeasonSchedule } from "../../../convex/gameweeks/seasonSchedule";
import { pickKey, type Pick } from "../../../convex/squads/squad";
import type { NewNews, NewsFlag, NewsRefusal, StoredNews } from "../../../convex/world/news";
import { isSame } from "../../../shared/sameSeries";
import { Empty, ErrorState, faceOff, Field, Loading, Select, Table } from "../../parts";
import { rowsOf } from "../lck-hub/server";
import { asError, simMoment, type Read } from "./AdminPage";
import { JOBS, WORDS } from "./words";

/** The News tab's calls: a pick's news written or changed, and cleared. */
export type NewsCalls = { onSetNews: (news: NewNews) => Promise<unknown>; onClearNews: (pick: Pick) => Promise<unknown> };

/** What the News tab reads: everyone in the game by team, the season's series, and the news kept. */
export type NewsReads = { rosters: Read<{ team: string; picks: RosterPick[] }[]>; schedule: Read<SeasonSchedule | null>; news: Read<StoredNews[]> };

/** The News tab's reads and calls, handed to the page as one. */
export type NewsDesk = NewsReads & NewsCalls;

/** The Select's value for no flag. */
const NO_FLAG = "none";

/** Why a save failed, in words: a refusal names the rule it broke. */
export function newsFailure(thrown: unknown): Error {
  if (!(thrown instanceof ConvexError)) return asError(thrown);
  return new Error(WORDS.newsRefused(thrown.data as NewsRefusal));
}

/**
 * The News tab (spec/12, News): a player's or a coach's short line, and the Not starting flag against one of his
 * team's series still to come (Craig, 28 Dec 2026). The news kept is listed, each with Edit and Clear; the flag
 * ends by itself once its series is played, the line stays until it is changed or cleared.
 */
export function NewsTab({ rosters, schedule, news, zone, onSetNews, onClearNews }: NewsDesk & { zone: string }) {
  // The sim's clock where it runs, else the moment the tab opened: a series to come is one after it.
  const [opened] = useState(() => Date.now());
  const [key, setKey] = useState<string | null>(null);
  const [line, setLine] = useState("");
  const [flag, setFlag] = useState<string>(NO_FLAG);
  const [result, setResult] = useState<Read<string>>();
  if (rosters === undefined || schedule === undefined || news === undefined) return <Loading rows={3} />;
  if (rosters instanceof Error || schedule instanceof Error || news instanceof Error) {
    const failed = [rosters, schedule, news].find((read) => read instanceof Error) as Error;
    return <ErrorState title={WORDS.failed} line={failed.message} />;
  }
  const people = rosters.flatMap(({ picks }) => picks);
  const kept = news;
  const picked = people.find((one) => pickKey(one) === key);
  const nameOf = (pick: Pick) => {
    const one = people.find((other) => pickKey(other) === pickKey(pick));
    return `${pick.teamId} ${one?.name ?? pick.id}`;
  };
  const now = schedule?.simNow ?? opened;
  /** A team's series still to come. */
  const toCome = (team: string) => (schedule ? rowsOf(schedule).filter((one) => one.teams.includes(team) && one.score === null && one.startsAt > now) : []);
  const series = picked ? toCome(picked.teamId) : [];
  /** The series still to come that a kept flag is against, at the time it is listed for now. */
  const listedFor = ({ teams, startsAt }: NewsFlag, among: readonly { teams: readonly string[]; startsAt: number }[]) =>
    among.find((one) => isSame({ teams: one.teams, startedAt: one.startsAt }, { teams, startedAt: startsAt }));
  /** A flag against a series, as the form and the list say it: `Not starting: Wed 3 Feb 8:00am HLE v T1`. */
  const flagSaid = ({ teams, startsAt }: { teams: readonly string[]; startsAt: number }) => WORDS.notStartingFor(`${simMoment(startsAt, zone)} ${faceOff(teams[0]!, teams[1]!)}`);
  // Picking someone with news, or pressing Edit on it, fills the form with what is kept.
  const choose = (chosen: string) => {
    const one = kept.find((other) => other.key === chosen);
    setKey(chosen);
    setLine(one?.line ?? "");
    setFlag(one?.flag ? String((listedFor(one.flag, toCome(one.pick.teamId)) ?? one.flag).startsAt) : NO_FLAG);
    setResult(undefined);
  };
  const press = (call: () => Promise<unknown>, done: string) => {
    setResult(undefined);
    call().then(
      () => {
        setKey(null);
        setLine("");
        setFlag(NO_FLAG);
        setResult(done);
      },
      (e: unknown) => setResult(newsFailure(e)),
    );
  };
  // A flag kept for a series no longer listed as to come stays offered, so Edit then Save keeps it.
  const storedFlag = kept.find((one) => one.key === key)?.flag;
  const keptFlag = storedFlag && listedFor(storedFlag, series) === undefined ? storedFlag : undefined;
  const save = () => {
    if (picked === undefined) return;
    const flagged = [...series, ...(keptFlag ? [keptFlag] : [])].find((one) => String(one.startsAt) === flag);
    const pick = { id: picked.id, teamId: picked.teamId, role: picked.role };
    press(() => onSetNews({ pick, line, ...(flagged && { flag: { teams: flagged.teams, startsAt: flagged.startsAt } }) }), WORDS.newsSaved);
  };
  const flagOptions = [
    { value: NO_FLAG, label: WORDS.noFlag },
    ...series.map((one) => ({ value: String(one.startsAt), label: flagSaid(one) })),
    ...(keptFlag ? [{ value: String(keptFlag.startsAt), label: flagSaid(keptFlag) }] : []),
  ];
  return (
    <section className="admin__sim">
      <div className="admin__presses">
        <Select label={JOBS.player} empty={JOBS.pickPlayer} value={key} options={people.map((one) => ({ value: pickKey(one), label: nameOf(one) }))} onChange={choose} />
        <Field label={WORDS.newsLine} value={line} onChange={(e) => setLine(e.target.value)} aside={WORDS.newsLineShape} />
        <Select label={WORDS.newsFlag} value={flag} options={flagOptions} onChange={setFlag} locked={picked === undefined} />
        <button type="button" className="admin__press key-off" disabled={picked === undefined} onClick={save}>
          {WORDS.saveNews}
        </button>
      </div>
      {result instanceof Error ? <ErrorState title={WORDS.failed} line={result.message} /> : result && <p role="status">{result}</p>}
      {kept.length === 0 ? (
        <Empty title={WORDS.noNews} />
      ) : (
        <Table
          own="admin__alerts"
          rows={kept}
          rowKey={(one) => one.key}
          columns={[
            { key: "who", head: JOBS.player, cell: (one) => nameOf(one.pick) },
            { key: "line", head: WORDS.newsLine, cell: (one) => one.line },
            { key: "flag", head: WORDS.newsFlag, className: "quiet", cell: (one) => (one.flag ? flagSaid(one.flag) : WORDS.noFlag) },
            {
              key: "edit",
              cell: (one) => (
                <button type="button" className="admin__press" aria-label={`${WORDS.edit} ${nameOf(one.pick)}`} onClick={() => choose(one.key)}>
                  {WORDS.edit}
                </button>
              ),
            },
            {
              key: "clear",
              cell: (one) => (
                <button type="button" className="admin__press" aria-label={`${WORDS.clearNews} ${nameOf(one.pick)}`} onClick={() => press(() => onClearNews(one.pick), WORDS.newsCleared)}>
                  {WORDS.clearNews}
                </button>
              ),
            },
          ]}
        />
      )}
    </section>
  );
}

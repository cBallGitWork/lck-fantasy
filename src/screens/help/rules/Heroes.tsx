import type { ReactNode } from "react";
import { BuffIcon, CaptainMark, against, cx, DOT, Loading, SeriesOutcome, sum, TierCrest, tierName, weekOfSeason, YOUR_TIME, gameNo } from "../../../parts";
import { countedGames, TEAM_CAP } from "../../../fixtures/week3";
import { ROLE_NAME, RoleIcon, type SlotKey } from "../../../rift";
import { BUDGET_SHORT, CAPTAIN_PICK, deadlineIn, deadlinesAhead, RAISED, SEASON_BUFFS, STAR, STARTERS, BENCH, tiersUp, type HelpData } from "../facts";
import { Named, SumTile } from "./SumTile";
import { BUFF_FACT_HEADS, BUFF_FACTS, PLAYOFFS, SERIES_WORDS, SQUAD_WORDS, SUMS, TIER_WORDS, TRANSFER_FACTS, type Hero } from "./words";

/** The seven starting slots, in the lineup's order, with what stands under two of them. */
const SLOTS = Object.keys(ROLE_NAME) as SlotKey[];
const SLOT_NOTE: Partial<Record<SlotKey, string>> = { flex: SQUAD_WORDS.flex, coach: SQUAD_WORDS.coach };
/** The coach's place among the starters, who is no player. */
const COACH_SLOTS = 1;

const Figure = ({ figure, name, note }: { figure: ReactNode; name: string; note: string | null }) => (
  <li>
    <b className="help__figure">{figure}</b>{" "}
    <span>
      {name} {note && <small>{note}</small>}
    </span>
  </li>
);

/** The seven starters and the bench, then the squad's three limits. */
function SquadHero() {
  return (
    <>
      <ul className="help__squad">
        {SLOTS.map((slot) => (
          <li key={slot} className="help__slot">
            <RoleIcon role={slot} solid unread className="help__role-icon" />
            <b>{ROLE_NAME[slot]}</b>
            {SLOT_NOTE[slot] && <small>{SLOT_NOTE[slot]}</small>}
          </li>
        ))}
        <li className="help__slot help__slot--bench">
          <b>{SQUAD_WORDS.bench}</b>
          <span>{SQUAD_WORDS.benchPlayers}</span>
        </li>
      </ul>
      <ul className="help__limits">
        <Figure figure={STARTERS + BENCH - COACH_SLOTS} name={SQUAD_WORDS.players} note={SQUAD_WORDS.andCoach} />
        <Figure figure={BUDGET_SHORT} name={SQUAD_WORDS.budget} note={RAISED.budget && SQUAD_WORDS.raised(RAISED.budget)} />
        <Figure figure={TEAM_CAP} name={SQUAD_WORDS.perTeam} note={SQUAD_WORDS.raised(RAISED.teamCap)} />
      </ul>
    </>
  );
}

const Sum = ({ times, total }: { times: number; total: number }) => (
  <strong className="help__sum-figure">
    {SUMS.own} <em>× {times}</em> = {total}
  </strong>
);

/** What a Captain makes of 10 points, and each of two under Double Captain. */
function CaptainHero() {
  return (
    <div className="help__sums">
      <div className="help__sum">
        <SumTile team={CAPTAIN_PICK.team} />
        <Named team={CAPTAIN_PICK.team} name={CAPTAIN_PICK.name}>
          <CaptainMark size="fact" unread /> {SUMS.captain.name}
        </Named>
        <Sum {...SUMS.captain} />
      </div>
      <div className="help__sum">
        <BuffIcon effect="doubleCaptain" className="help__sum-buff" />
        <Named name={SUMS.double.name}>
          <CaptainMark size="fact" unread />
          <CaptainMark size="fact" unread /> {SUMS.double.word}
        </Named>
        <Sum {...SUMS.double} />
      </div>
    </div>
  );
}

/** Facts in a row on a desk and a row each on a phone: what each is, its figure, and what follows it. */
const FactLine = ({ facts, weeks = false }: { facts: readonly { when: string; figure: string; then?: string }[]; weeks?: boolean }) => (
  <dl className={cx("help__line", weeks && "help__line--weeks")}>
    {facts.map(({ when, figure, then }) => (
      <div key={when}>
        <dt>{when}</dt>
        <dd>
          <b>{figure}</b>
          {then && <span> {then}</span>}
        </dd>
      </div>
    ))}
  </dl>
);

const TransfersHero = () => <FactLine facts={TRANSFER_FACTS.map(([when, figure]) => ({ when, figure }))} />;

/** Each buff the season has: its icon, what it does, where it is played, the week after, and whether it can be cancelled. */
function BuffsHero() {
  return (
    <div className="help__buffs">
      {SEASON_BUFFS.map(({ name, effect }) => {
        const { does, ...facts } = BUFF_FACTS[name as keyof typeof BUFF_FACTS];
        return (
          <article key={name} className="help__buff">
            <BuffIcon effect={effect} className="help__buff-icon" />
            <h3 className="help__buff-name">{name}</h3>
            <p>{does}</p>
            <dl>
              {(Object.keys(facts) as (keyof typeof facts)[]).map((fact) => (
                <div key={fact}>
                  <dt>{BUFF_FACT_HEADS[fact]}</dt>
                  <dd>{facts[fact]}</dd>
                </div>
              ))}
            </dl>
          </article>
        );
      })}
    </div>
  );
}

/** A normal week beside the knockouts'. */
function PlayoffsHero() {
  return (
    <table className="help__figures help__figures--playoffs">
      <thead>
        <tr>
          <td />
          {PLAYOFFS.heads.map((head) => (
            <th key={head}>{head}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {PLAYOFFS.rows.map(({ name, normal, raised, changes }) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td>{normal}</td>
            <td>{changes ? <b className="help__raised">{raised}</b> : raised}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The example series: a player's three games, won 2–1. */
const GAMES = [7, 5, 2] as const;
const WON = [2, 1] as const;

/** A player's series: the games that count, the one that doesn't, and the sum. */
function ScoringHero({ data }: { data: HelpData }) {
  const counted = countedGames(GAMES);
  return (
    <>
      <div className="help__series">
        <div className="help__sum">
          <SumTile team={STAR.team} />
          <Named team={STAR.team} name={STAR.name}>
            {against([CAPTAIN_PICK.team])}
            {DOT}
            <SeriesOutcome s={[...WON]} />
          </Named>
        </div>
        <ol className="help__games">
          {GAMES.map((points, i) => (
            <li key={points} className={cx("help__game", !counted.has(i) && "help__game--dropped")}>
              <small>{gameNo(i + 1)}</small> <b>{points}</b> {!counted.has(i) && <small>{SERIES_WORDS.dropped}</small>}
            </li>
          ))}
        </ol>
        <strong className="help__series-total">{sum(GAMES.filter((_, i) => counted.has(i)))}</strong>
      </div>
      <p className="help__series-note">{SERIES_WORDS.best(data.series.bestGames)}</p>
    </>
  );
}

/** The deadlines still to come, in the manager's own time. */
function DeadlinesHero({ data }: { data: HelpData }) {
  const ahead = deadlinesAhead(data);
  if (!ahead) return <Loading />;
  return (
    <>
      <p className="help__your-time">{YOUR_TIME}</p>
      <FactLine
        weeks
        facts={ahead.map(({ week, deadline }) => {
          const { day, time } = deadlineIn(deadline, data.zone);
          return { when: weekOfSeason(week), figure: day, then: time };
        })}
      />
    </>
  );
}

/** The ten tiers' crests, Iron to Challenger, each over where it starts. */
function RanksHero({ data }: { data: HelpData }) {
  return (
    <>
      <ol className="help__tiers">
        {tiersUp(data.tiers).map(({ tier, tops }) => (
          <li key={tier}>
            <TierCrest tier={tier} home className="help__crest" />
            <b>{tierName({ tier, division: null })}</b>
            <small>{TIER_WORDS.top(Math.max(...tops))}</small>
          </li>
        ))}
      </ol>
      <p className="help__series-note">{TIER_WORDS.starts}</p>
    </>
  );
}

const HEROES: Record<Hero, (props: { data: HelpData }) => ReactNode> = {
  squad: SquadHero,
  captain: CaptainHero,
  transfers: TransfersHero,
  buffs: BuffsHero,
  playoffs: PlayoffsHero,
  scoring: ScoringHero,
  deadlines: DeadlinesHero,
  ranks: RanksHero,
};

/** A section's opening: its rule shown. */
export function HeroOf({ hero, data }: { hero: Hero; data: HelpData }) {
  const Part = HEROES[hero];
  return (
    <div className="help__hero">
      <Part data={data} />
    </div>
  );
}

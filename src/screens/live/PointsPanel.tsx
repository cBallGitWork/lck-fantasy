import { Cake, DOT, gameNo, GoLink, ArrowLink, LiveTag, NONE, NotFinalTag, pointsOf, pointsOrNone, SectionHead, TeamCode, VERSUS } from "../../parts";
import { cardGo, managerWeekGo, PATHS } from "../../paths";
import { MarkBadge, RoleIcon } from "../../rift";
import type { Panel, PanelPlayer, RestPlayer } from "./types";
import { WORDS } from "./words";

/** This series' games: `G1 4 · G2 1 Live 3/0/2`, a dash for a game with no reading. */
function GameLine({ player }: { player: PanelPlayer }) {
  const games = player.games.map((g, i) => `${gameNo(i + 1)} ${pointsOrNone(g)}`).join(DOT);
  return (
    <span className="live__games quiet num">
      {games}
      {player.won !== undefined && `${DOT}${WORDS.won} +${player.won}`}
      {player.liveGame && <LiveTag />}
      {player.kda}
    </span>
  );
}

function PlayerRow({ player }: { player: PanelPlayer }) {
  return (
    <GoLink go={cardGo(player.id, player.role === "coach")} className="live__row">
      <RoleIcon role={player.role} className="live__row-icon" />
      <span>
        <span className="live__name">
          {player.name}
          <Cake name={player.name} />
          <small className="live__team quiet">
            <TeamCode team={player.team} />
          </small>
          {player.mark && <MarkBadge mark={player.mark} className="live__mark" />}
        </span>
        <GameLine player={player} />
      </span>
      <span className="live__points num">{pointsOrNone(player.points)}</span>
    </GoLink>
  );
}

function RestRow({ player }: { player: RestPlayer }) {
  return (
    <GoLink go={cardGo(player.id, player.role === "coach")} className="live__rest">
      <span className="live__rest-name">
        <RoleIcon role={player.role} className="live__rest-icon" />
        {player.name}
        <Cake name={player.name} />
        <small className="live__team quiet">
          <TeamCode team={player.team} />
        </small>
        {player.mark && <MarkBadge mark={player.mark} className="live__mark" />}
      </span>
      <span className="live__points num">{pointsOrNone(player.points)}</span>
    </GoLink>
  );
}

/** Your week with Average and Highest, your players in the series, the rest of your week, Points ›. */
export function PointsPanel({ panel, down }: { panel: Panel; down?: boolean }) {
  const { week, series } = panel;
  return (
    <>
      {down && (
        <div className="live__down" role="status">
          <b className="live__down-title">{WORDS.downTitle}</b>
          {WORDS.downNote}
        </div>
      )}
      <SectionHead>
        {WORDS.yourWeek}
        {week.notFinal && <NotFinalTag />}
      </SectionHead>
      <div className="live__total">
        <span className="live__key num">{pointsOf(week.total)}</span>
        <span className="live__avg">
          {WORDS.average} <b className="live__figure num">{week.average ?? NONE}</b>
        </span>
        {week.highest === null || week.highest.by === null ? (
          <span className="live__avg">
            {WORDS.highest} <b className="live__figure num">{week.highest === null ? NONE : pointsOf(week.highest.points)}</b>
          </span>
        ) : (
          <GoLink className="live__avg" go={managerWeekGo(week.highest.by, week.week)}>
            {WORDS.highest} <b className="live__figure num">{pointsOf(week.highest.points)}</b>
            <span className="live__go">›</span>
          </GoLink>
        )}
      </div>
      {series && (
        <SectionHead>
          <TeamCode team={series.home} /> {VERSUS} <TeamCode team={series.away} />
        </SectionHead>
      )}
      {panel.players.map((p) => (
        <PlayerRow key={p.id} player={p} />
      ))}
      {series && <SectionHead className="live__apart">{WORDS.rest}</SectionHead>}
      {panel.rest.map((p) => (
        <RestRow key={p.id} player={p} />
      ))}
      <span className="live__more">
        <ArrowLink go={{ to: PATHS.points }}>{WORDS.points}</ArrowLink>
      </span>
    </>
  );
}

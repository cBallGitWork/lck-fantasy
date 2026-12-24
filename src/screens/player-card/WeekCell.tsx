/** A week's number on its first row; blank on the rest. */
export function WeekCell({ week, starts }: { week: number; starts: boolean }) {
  return starts ? <span className="player-card__quiet">{week}</span> : null;
}

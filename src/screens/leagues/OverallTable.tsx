import { ViewToggle } from "../../parts";
import { LeaguePanel, TableBody, WhichTable, type TableProps } from "./LeagueTable";
import { TierPicks } from "./TierPicks";
import type { LeagueView, OverallGroup } from "./types";
import { seasonLine, WORDS } from "./words";

/**
 * Overall: its name in the header with the season, and the split on a split's tab; the tabs, with its groups at the right on the
 * grouped tab; the table, then the pager with Find me; under it, once the week's deadline has passed, the Captains and buffs by
 * tier. Only the season's table has a Tier column: one tier for the season, none for a split (spec/08). Where there is no
 * table yet, before the season's or a split's first points, there are no groups either.
 */
export function OverallTable({
  league,
  group,
  onGroup,
  ...table
}: { league: Extract<LeagueView, { kind: "overall" }>; group: OverallGroup; onGroup: (group: OverallGroup) => void } & TableProps) {
  const { competition } = table;
  const none = !table.table && table.status === undefined;
  const grouped = table.tab === competition.groupedTab && !league.startsOn && !none;
  return (
    <>
      <LeaguePanel
        title={league.name}
        sub={seasonLine(competition, table.tab)}
        label={league.name}
        tabs={<WhichTable {...table} />}
        beside={grouped && <ViewToggle options={competition.groups} chosen={group} onChoose={onGroup} label={WORDS.group} />}
      >
        <TableBody league={league} tiered={table.tab === competition.seasonTab} {...table} />
      </LeaguePanel>
      {league.deadlinePassed && league.tierPicks.length > 0 && <TierPicks week={league.week} picks={league.tierPicks} />}
    </>
  );
}

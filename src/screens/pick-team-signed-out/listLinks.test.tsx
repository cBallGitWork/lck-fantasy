import { expect, test } from "vitest";
import { html, noop } from "../../testing/render";
import type { GuestPlayer } from "./pick";
import type { ListFilters } from "../../rift";
import { PlayerList } from "./PlayerList";

const ALL: ListFilters = { role: null, search: "", team: null, sort: "price" };

test("each name opens his card by the one id every page uses: a player's handle, a coach's team code (#891), as opened from here so its Buy comes back (#1203)", () => {
  const players: GuestPlayer[] = [
    { name: "Faker", team: "T1", role: "mid", priceWon: 2, points: null, ownedPct: null },
    // Renamed since: the server keys him by his old handle (#685).
    { name: "Kanavi", id: "JunJia", team: "HLE", role: "jng", priceWon: 1, points: null, ownedPct: null },
    { name: "kkOma", team: "T1", role: "coach", priceWon: 0, points: null, ownedPct: null },
  ];
  const out = html(<PlayerList week="Week 4" players={players} series={{}} teams={[]} refused={null} filters={ALL} onFilters={noop} isPicked={() => false} onPick={noop} onRemove={noop} />);
  expect(out).toContain('href="/player/faker?from=createTeam"');
  expect(out).toContain('href="/player/junjia?from=createTeam"');
  expect(out).toContain('href="/coach/t1?from=createTeam"');
  expect(out).not.toContain("/coach/kkoma");
});

// lolesports.com's LCK page (lolesports.com/en-US/leagues/lck), saved 2 Dec 2026 and cut down: the
// page's Apollo push kept as it came, its series cut to four, and their VODs, images and streams
// dropped. The page lists the LCK and the internationals; in December it has no LCK series, so its
// four are Worlds 2026's: a Bo1, two Bo3s (LYON v Gen.G, whose game 1 is live.fixture.ts's) and a Bo5.
import pageText from "./lolesports-lck.html?raw";

export const SCHEDULE_PAGE = pageText;
/** The page's league for its four series. */
export const SCHEDULE_LEAGUE = "worlds";
/** LYON v Gen.G, Bo3, 25 Oct 2026 22:00 UTC: won 2-1, every game played. */
export const LYON_GEN = { matchId: "115660540726095041", teams: ["LYON", "GEN"], games: ["115660540726095042", "115660540726095043", "115660540726095044"] };

const PUSH = /\.push\((.*)\)<\/script>/;

/** The LYON v Gen.G series object as the page holds it, for a test to change and wrap in a page. */
function lyonGenEvent(): Record<string, unknown> {
  const push = JSON.parse(PUSH.exec(pageText)![1]!.replaceAll(":undefined", ":null")) as { rehydrate: Record<string, { data: { esports?: { events: { id: string }[] } } | null }> };
  const events = Object.values(push.rehydrate).flatMap((entry) => entry.data?.esports?.events ?? []);
  return structuredClone(events.find((event) => event.id === LYON_GEN.matchId)!) as Record<string, unknown>;
}

/** LYON v Gen.G's series object as it stood before game 1, nothing played and no result, filed under
 *  `leagueSlug`. */
export function lyonGenToCome(leagueSlug = SCHEDULE_LEAGUE) {
  const event = lyonGenEvent() as {
    state: string;
    league: { slug: string };
    match: { state: string; games: { state: string }[] };
    matchTeams: { code: string; result: unknown }[];
  };
  event.state = event.match.state = "unstarted";
  event.league.slug = leagueSlug;
  for (const game of event.match.games) game.state = "unstarted";
  for (const team of event.matchTeams) team.result = null;
  return event;
}

/** A page holding `events` as the real one does, with a loading query's `undefined` beside them. */
export const pageOf = (...events: unknown[]) =>
  `<script>(window[Symbol.for("ApolloSSRDataTransport")] ??= []).push({"rehydrate":{"a":{"data":undefined,"loading":true},` +
  `"b":{"data":{"esports":{"events":${JSON.stringify(events)}}}}}})</script>`;

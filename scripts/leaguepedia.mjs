// Leaguepedia (https://lol.fandom.com, CC BY-SA 3.0) for the fetch scripts: its address, the headers
// every request sends, and its Cargo tables. Politely: a generic User-Agent; a Cargo refusal (rate
// limit) is waited out a minute at a time, and any other error stops it.
export const API = "https://lol.fandom.com/api.php";
const RETRY_MS = 60_000;
const TRIES = 5;
export const HEADERS = { "User-Agent": "flol-data-snapshot/1.0 (one-off snapshot)" };

/** A Cargo query's rows; `params` are the query's own (tables, fields, where, limit). */
export async function cargoQuery(params) {
  const search = new URLSearchParams({ action: "cargoquery", format: "json", ...params });
  for (let i = 0; i < TRIES; i++) {
    const response = await fetch(`${API}?${search}`, { headers: HEADERS });
    if (!response.ok) throw new Error(`Leaguepedia: ${response.status}`);
    const json = await response.json();
    if (json.error?.code === "ratelimited") {
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      continue;
    }
    if (json.error) throw new Error(`Leaguepedia: ${json.error.code}: ${json.error.info}`);
    return json.cargoquery.map((r) => r.title);
  }
  throw new Error(`Leaguepedia: still rate limited after ${TRIES} tries.`);
}

/** A string as a Cargo `where` quotes it. */
export const quote = (s) => `"${s.replaceAll('"', '\\"')}"`;

/** A player's handle from his page's name: a disambiguated page is `Peter (Jeong Yun-su)`. */
export const handleOf = (id) => id.replace(/ \(.*\)$/, "");

/**
 * One field of Leaguepedia's Players table for each player in a rosters file, by `teams.json`'s Leaguepedia team
 * names: `{ player, value }` in the file's order, `value` none where Leaguepedia has none. Matched on the team and
 * the handle, capitals aside, as two people can share a handle.
 */
export async function rosterField(teams, players, field) {
  const pages = new Map(teams.map(({ code, leaguepedia }) => [code, leaguepedia]));
  const teamOf = (player) => (player.academy ? pages.get(player.team).academy : pages.get(player.team).team);
  const rows = await cargoQuery({
    tables: "Players",
    fields: `Players.ID=id,Players.Team=team,Players.${field}=value`,
    where: `Players.Team IN (${[...new Set(players.map(teamOf))].map(quote).join(",")}) AND Players.${field} IS NOT NULL`,
    limit: "500",
  });
  return players.map((player) => {
    const row = rows.find((one) => one.team === teamOf(player) && handleOf(one.id).toLowerCase() === player.handle.toLowerCase());
    return { player, value: row?.value || undefined };
  });
}

/** A rosters file's player as the fetch scripts name him, for the list of those Leaguepedia has nothing for. */
export const namedPlayer = (player) => `${player.team} ${player.handle}${player.academy ? " (academy)" : ""}`;

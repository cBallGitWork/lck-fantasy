// Reads the Series page's rendered HTML for its tests: the meta line, Events' rows and Player stats' half-rows.
import { plain } from "../../testing/render";

/** The line under the scorebug, as text. */
export const metaLine = (out: string) => plain((out.split('class="series__meta"')[1] ?? "").split("</div>")[0]!);

/** Each Events row as its home side, its word and its away side. */
export const eventRows = (out: string) =>
  [...out.matchAll(/class="series__event-side series__event-side--home">(.*?)<\/div><div class="series__event-mark">(.*?)<\/div><div class="series__event-side">(.*?)<\/div>/g)].map(([, home = "", mark = "", away = ""]) => [
    plain(home),
    plain(mark),
    plain(away),
  ]);

/** Each Player stats half-row (one side of a role), as text, in the page's order. */
const halves = (out: string) =>
  out
    .split('class="series__half ')
    .slice(1)
    .map((half) => ({
      side: half.startsWith("series__half--home") ? "home" : "away",
      mine: half.startsWith("series__half--home series__half--mine") || half.startsWith("series__half--away series__half--mine"),
      style: (half.match(/style="([^"]*)"/) ?? [])[1] ?? "",
      body: half.slice(half.indexOf(">") + 1).replace(/<div $/, ""),
    }));

export const ofName = (out: string, name: string) => halves(out).find((h) => h.body.includes(`<b>${name}</b>`))!;

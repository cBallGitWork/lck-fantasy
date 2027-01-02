// @vitest-environment node
// A paged list read to its end, and drawn from nothing each time, as a page is while the one before it is held (src/app/hold.ts).
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { expect, test } from "vitest";
import { api } from "../../../convex/_generated/api";
import { html } from "../../testing/render";
import { useEveryPage } from "./useEveryPage";

/** Two pages of managers, by the cursor each starts at. */
const PAGES: Record<string, object> = {
  null: { page: [{ teamName: "Ace" }], isDone: false, continueCursor: "next" },
  next: { page: [{ teamName: "Bo" }], isDone: true, continueCursor: "" },
};

/** A client that answers a question asked before, and only then, as the server would. */
function client() {
  const asked = new Set<string>();
  const watchQuery = (_: unknown, args: { paginationOpts: { cursor: string | null } }) => ({
    localQueryResult: () => {
      const question = JSON.stringify(args);
      if (asked.has(question)) return PAGES[String(args.paginationOpts.cursor)];
      asked.add(question);
      return undefined;
    },
    onUpdate: () => () => {},
    journal: () => undefined,
  });
  return { asked, client: { watchQuery } as unknown as ConvexReactClient };
}

function Members() {
  const members = useEveryPage(api.leagues.page.leagueMembers, { competition: "LCK", year: 2027, league: "pub" });
  return <p>{members ? members.map((one) => one.teamName).join(", ") : "Loading"}</p>;
}

test("drawn afresh it asks the same questions, so each answer that came is there, and every page is read (F43)", () => {
  const server = client();
  const draw = () => html(<ConvexProvider client={server.client}><Members /></ConvexProvider>);
  expect(draw()).toContain("Loading");
  expect(draw()).toContain("Loading");
  expect(draw()).toContain("Ace, Bo");
  expect(server.asked.size).toBe(2);
});

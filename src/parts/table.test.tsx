// @vitest-environment node
import { expect, test } from "vitest";
import { SAMPLE_MANAGER } from "../fixtures/week3";
import { html } from "../testing/render";
import { Table, type Column } from ".";

test("a table right-aligns figures and truncates a long name with its full text", () => {
  const rows = [
    { name: "Chovy Was Right There", total: 1187 },
    { name: "Baron Steal FC", total: 1198 },
  ];
  const out = html(
    <Table
      rows={rows}
      rowKey={(r) => r.name}
      selected={(r) => r.name === SAMPLE_MANAGER.team}
      stickyHead
      columns={[
        { key: "name", head: "Team", cell: (r) => r.name, fullText: (r) => r.name },
        { key: "total", head: "Total", cell: (r) => r.total, figure: true, width: "goCol", sorted: true, group: true },
      ]}
    />,
  );
  expect(out).toContain('title="Chovy Was Right There"');
  expect(out).toContain('class="table__figure num table__group">1187');
  expect(out).toContain("table__row--selected");
  expect(out).toContain("table--sticky-head");
  expect(out).toContain('aria-sort="descending"');
  expect(out).toContain("width:var(--m-go-col)");
});

test("a row that opens something ends with a named ›", () => {
  const rows = [{ id: "minji", name: "Chovy Was Right There" }];
  const columns = [{ key: "name", head: "Team", cell: (r: (typeof rows)[number]) => r.name }];
  const linked = html(
    <Table rows={rows} rowKey={(r) => r.id} columns={columns} open={{ name: (r) => r.name, go: (r) => ({ to: "/manager/$managerId", params: { managerId: r.id } }) }} />,
  );
  expect(linked).toMatch(/<a[^>]*href="\/manager\/minji"[^>]*aria-label="Open Chovy Was Right There"|<a[^>]*aria-label="Open Chovy Was Right There"[^>]*href="\/manager\/minji"/);
  const keyed = html(<Table rows={rows} rowKey={(r) => r.id} columns={columns} open={{ name: (r) => r.name, onOpen: () => {} }} />);
  expect(keyed).toContain('<button type="button" aria-label="Open Chovy Was Right There">›</button>');
});

test("where the whole row opens, its one link is the page's own, and › is a sign no reader hears", () => {
  const rows = [{ id: "minji", name: "Chovy Was Right There" }];
  const columns = [{ key: "name", head: "Team", cell: (r: (typeof rows)[number]) => <a href={`/manager/${r.id}`}>{r.name}</a> }];
  const out = html(<Table rows={rows} rowKey={(r) => r.id} columns={columns} open={{ wholeRow: true, className: "x__go" }} />);
  expect(out).toContain('<tr class="table__row--opens"><td><a href="/manager/minji">Chovy Was Right There</a></td><td class="table__go x__go"><span aria-hidden="true">›</span></td></tr>');
  expect(out).not.toContain("aria-label");
});

test("a table draws a sub-row above a row: a group's head with its aside", () => {
  const rows = [
    { slot: "Top", group: "Week 3" },
    { slot: "Bot", group: "" },
  ];
  const out = html(
    <Table
      rows={rows}
      rowKey={(r) => r.slot}
      columns={[{ key: "slot", head: "Slot", cell: (r) => r.slot }]}
      subAbove={(r) => (r.group ? { head: <b>{r.group}</b>, aside: "1 free" } : undefined)}
      open={{ name: (r) => r.slot, onOpen: () => {} }}
    />,
  );
  expect(out).toContain('<tr class="table__sub"><td colSpan="2"><b>Week 3</b><span class="table__sub-aside">1 free</span></td></tr><tr><td>Top</td>');
  expect(out).toContain('<td>Bot</td>');
  expect(out.match(/table__sub"/g)).toHaveLength(1);
});

type Row = { name: string; pts: number };
const ROWS: Row[] = [
  { name: "Faker", pts: 9 },
  { name: "Zeus", pts: 3 },
];
const NAME: Column<Row> = { key: "name", className: "x__name", cell: (r) => r.name };
const PTS: Column<Row> = { key: "pts", figure: true, cell: (r) => r.pts };

test("a page's own table: its class, no head row when no column has one, a row under a row, a row to choose", () => {
  const out = html(
    <Table
      own="x__rows"
      rows={ROWS}
      rowKey={(r) => r.name}
      columns={[NAME, PTS]}
      onRow={(r) => (r.name === "Faker" ? () => {} : undefined)}
      rowBelow={(r) => (r.pts > 5 ? { className: "x__below", cell: "Top" } : undefined)}
    />,
  );
  expect(out).toContain('class="table table--own x__rows"');
  expect(out).not.toContain("<thead>");
  expect(out).toContain('<tr role="button" tabindex="0" aria-pressed="false"><td class="x__name">Faker</td>');
  expect(out).toContain('<tr class="x__below"><td colSpan="2">Top</td></tr><tr><td class="x__name">Zeus</td>');
});

test("a head can span columns, and the head row and a head take a page's own class", () => {
  const columns = [{ ...NAME, head: "Week 3", headSpan: 2 }, PTS, { ...PTS, key: "own", head: "Pts", headClass: "num" }];
  const out = html(<Table rows={ROWS} rowKey={(r) => r.name} headRowClass="x__sub" columns={columns} />);
  expect(out).toContain('<tr class="x__sub"><th scope="col" colSpan="2">Week 3</th><th scope="col" class="table__figure num">Pts</th></tr>');
});

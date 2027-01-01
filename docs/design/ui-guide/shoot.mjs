// The UI guide's pictures (docs/design/ui-guide.md), each part as the site draws it, the LCK's over the LEC's.
// Run: FLOL_REGIONS=lck,lec npx vite --port 5734, then node docs/design/ui-guide/shoot.mjs [name]
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const HERE = dirname(fileURLToPath(import.meta.url)), SITE = "http://localhost:5734", MARGIN = 12;
/** name: [the page after its region, what to picture on it, the window's width, the most of it to show]. */
const PICTURES = {
  "page-head": ["/pick-team", ".deadline-head"],
  "ruled-head": ["/stats", ".ruled-head"],
  band: ["/pick-team?state=slots", ".section-head"],
  "player-rows": ["/pick-team?state=slots", ".squad-table", 1440, 300],
  "pick-list": ["/transfers?state=bought", ".player-table", 1440, 300],
  lineup: ["?state=buff", ".slot-row"],
  "lineup-phone": ["?state=buff", ".slot-row", 390, 420],
  "short-card": ["/pick-team", ".short-card"],
  buffs: ["/pick-team", ".buff-card >> nth=0"],
  "buff-keys": ["/transfers?state=two-buffs", ".buff-key >> nth=0"],
  week: ["/pick-team", ".series-mirror"],
  table: ["/leagues/pub-league", ".table", 1440, 300],
  "list-row": ["", ".list-row >> nth=0"],
  warning: ["", ".warning-bar"],
  overall: ["", ".overall-line"],
  "save-bar": ["/transfers?state=bought", ".save-bar"],
  sheet: ["/transfers?state=confirm", "[role=dialog]", 1440, 700],
  results: ["/player/faker", ".series-strip"],
  tabs: ["/stats", ".tabs"],
};

const browser = await chromium.launch({ channel: "chrome" }), only = process.argv[2];
async function part(league, [path, find, width = 1440, tallest = 900]) {
  const page = await browser.newPage({ viewport: { width, height: 1200 } });
  await page.goto(`${SITE}/${league}${path}`, { waitUntil: "networkidle" });
  const at = page.locator(find).filter({ visible: true }).first();
  await at.scrollIntoViewIfNeeded();
  const box = await at.boundingBox();
  const x = Math.max(0, box.x - MARGIN), y = Math.max(0, box.y - MARGIN);
  const shot = await page.screenshot({ clip: { x, y, width: Math.min(width - x, box.width + 2 * MARGIN), height: Math.min(1200 - y, tallest, box.height + 2 * MARGIN) } });
  await page.close();
  return `<img src="data:image/png;base64,${shot.toString("base64")}">`;
}
const chosen = Object.entries(PICTURES).filter(([name]) => !only || name === only);
async function work() {
  for (let next = chosen.shift(); next; next = chosen.shift()) {
    const [name, what] = next, both = await Promise.all([part("lck", what), part("lec", what)]), sheet = await browser.newPage();
    await sheet.setContent(`<body style="margin:0"><div id="both" style="display:inline-flex;flex-direction:${what[2] === 390 ? "row" : "column"};gap:8px">${both.join("")}</div>`);
    await sheet.locator("#both").screenshot({ path: join(HERE, `${name}.png`) });
    await sheet.close();
  }
}
await Promise.all([work(), work(), work()]);
await browser.close();

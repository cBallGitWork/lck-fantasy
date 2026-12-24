// The reskin's one made-up dataset for Home, nothing live: the evening before Week 4's deadline, in each
// region. Every look draws from this, so a fact has one value in every picture. `?r=lec` picks the LEC.
// The LCK's team is Pick Team's (../../approved/pick-team/data.js); the LEC's is made up from
// data/lec/rosters-2027.json. Art that stays (crests, shirts, role icons, the tier crest) is read, never redrawn.
(function () {
  const region = new URLSearchParams(location.search).get("r") === "lec" ? "lec" : "lck";
  const ART = "../../../../data/" + region + "/";

  const TEAMS = {
    lck: { T1: "#E2012D", GEN: "#AA8A00", HLE: "#F3741B", DK: "#F5F5F5", KT: "#EC1B23", DNS: "#1F4FD8", NS: "#ED1C24", KRX: "#E4007F", BRO: "#00563A", BFX: "#FFC20E" },
    lec: { FNC: "#FF5A00", G2: "#17171C", GX: "#1E4FE0", KC: "#9BE3D9", MKOI: "#2F45D8", NAVI: "#FDF135", SHFT: "#E8303A", SK: "#5B32C8", TH: "#C2A15E", VIT: "#FFE500" },
  };

  const DATA = {
    lck: {
      league: "LCK", account: "Baron Steal FC", hangul: "바론 스틸 FC", favourite: "T1",
      what: "Flol is a free fantasy game for the LCK. Pick real players and score from their games.",
      nav: ["Home", "Pick Team", "Transfers", "Points", "Leagues", "Stats", "Schedule", "Live"],
      tier: { name: "Emerald I", hangul: "에메랄드 1", key: "Emerald", rank: "48,211", move: "6,904", up: true },
      deadline: { week: "Week 4", count: [["9", "h"], ["45", "m"]], when: "Wed 7:45am", freeTransfers: 0,
        next: [["Week 5", "Wed 27 Jan 7:45am"], ["Week 6", "Wed 3 Feb 7:45am"], ["Week 7", "Wed 10 Feb 7:45am"]] },
      // slot, name, team, role (for Flex and the bench), this week's opponents, flags
      lineup: [
        { slot: "top", name: "Zeus", team: "HLE", v: ["DK", "NS"] },
        { slot: "jng", name: "Canyon", team: "GEN", v: ["BRO", "T1"] },
        { slot: "mid", name: "Faker", team: "T1", v: ["KT", "GEN"], captain: true },
        { slot: "bot", name: "Ruler", team: "GEN", v: ["BRO", "T1"] },
        { slot: "sup", name: "Delight", team: "HLE", v: ["DK", "NS"] },
        { slot: "flex", name: "Siwoo", team: "DK", role: "Top", v: ["HLE", "KT"], news: "Not starting", newsDay: "Wed" },
        { slot: "coach", name: "kkOma", team: "T1", v: ["KT", "GEN"] },
      ],
      bench: [{ order: 1, role: "Mid", name: "Bdd", team: "KT" }, { order: 2, role: "Jungle", name: "Cuzz", team: "KT" }],
      series: [["Wed", "HLE", "DK", "8:00am"], ["Wed", "T1", "KT", "10:30am"], ["Thu", "GEN", "BRO", "8:00am"], ["Thu", "DNS", "KRX", "10:30am"], ["Fri", "NS", "BRO", "8:00am"], ["Fri", "BFX", "DNS", "10:30am"], ["Sat", "HLE", "NS", "8:00am"], ["Sat", "DK", "KT", "10:30am"], ["Sun", "KRX", "BFX", "8:00am"], ["Sun", "T1", "GEN", "10:30am"]],
      lastWeek: { week: "Week 3", total: 109, state: "Final", average: 79, highest: 136,
        star: { name: "Kiin", team: "GEN", pts: 19, owned: "9%" }, flop: { name: "Oner", team: "T1", pts: 3, owned: "52%" } },
      following: { week: "Week 3", rows: [["Minji", "GEN v KT", 20], ["Dan", "T1 v HLE", 34], ["Jae", "NS v KRX", 9]], led: "Sell your bot laner", ledBy: "Jeer from Minji · Week 3" },
      all: { week: "Week 4 so far", captained: { name: "Faker", team: "T1", fig: "34%", yours: true }, bought: { name: "Kiin", team: "GEN", fig: "41,208" }, sold: { name: "Zeka", team: "HLE", fig: "31,412" } },
      leagues: [["United Kingdom", "1,402", 1, "233"], ["T1 supporters", "3,118", 1, "510"], ["Pub League", "2nd", 1, "1"], ["Flol Discord", "14th", -1, "2"]],
    },
    lec: {
      league: "LEC", account: "Baron Steal EU", hangul: "", favourite: "FNC",
      what: "Flol is a free fantasy game for the LEC. Pick real players and score from their games.",
      nav: ["Home", "Pick Team", "Transfers", "Points", "Leagues", "Stats", "Schedule", "Live"],
      tier: { name: "Emerald I", hangul: "", key: "Emerald", rank: "12,877", move: "1,930", up: true },
      deadline: { week: "Week 4", count: [["9", "h"], ["45", "m"]], when: "Fri 4:45pm", freeTransfers: 0,
        next: [["Week 5", "Fri 12 Feb 4:45pm"], ["Week 6", "Fri 19 Feb 4:45pm"], ["Week 7", "Sat 27 Feb 2:45pm"]] },
      lineup: [
        { slot: "top", name: "BrokenBlade", team: "MKOI", v: ["TH", "G2"] },
        { slot: "jng", name: "Razork", team: "TH", v: ["MKOI", "NAVI"] },
        { slot: "mid", name: "Caps", team: "G2", v: ["FNC", "MKOI"], captain: true },
        { slot: "bot", name: "Caliste", team: "KC", v: ["NAVI", "FNC"] },
        { slot: "sup", name: "Mikyx", team: "G2", v: ["FNC", "MKOI"] },
        { slot: "flex", name: "Larssen", team: "NAVI", role: "Mid", v: ["KC", "TH"], news: "Not starting", newsDay: "Sat" },
        { slot: "coach", name: "GrabbZ", team: "FNC", v: ["G2", "KC"] },
      ],
      bench: [{ order: 1, role: "Mid", name: "Vladi", team: "FNC" }, { order: 2, role: "Jungle", name: "Elyoya", team: "MKOI" }],
      series: [["Fri", "MKOI", "TH", "5:00pm"], ["Fri", "G2", "FNC", "7:15pm"], ["Sat", "KC", "NAVI", "5:00pm"], ["Sat", "VIT", "SK", "7:15pm"], ["Sat", "GX", "SHFT", "9:30pm"], ["Sun", "FNC", "KC", "5:00pm"], ["Sun", "G2", "MKOI", "7:15pm"], ["Sun", "TH", "NAVI", "9:30pm"]],
      lastWeek: { week: "Week 3", total: 96, state: "Final", average: 71, highest: 128,
        star: { name: "Caliste", team: "KC", pts: 21, owned: "14%" }, flop: { name: "Jojopyun", team: "MKOI", pts: 2, owned: "47%" } },
      following: { week: "Week 3", rows: [["Lena", "G2 v KC", 24], ["Dan", "FNC v VIT", 31], ["Tomas", "SK v GX", 8]], led: "Your jungler is lost", ledBy: "Jeer from Lena · Week 3" },
      all: { week: "Week 4 so far", captained: { name: "Caps", team: "G2", fig: "41%", yours: true }, bought: { name: "Caliste", team: "KC", fig: "9,612" }, sold: { name: "Jojopyun", team: "MKOI", fig: "7,204" } },
      leagues: [["United Kingdom", "402", 1, "61"], ["FNC supporters", "1,118", 1, "140"], ["Pub League EU", "3rd", -1, "1"], ["Flol Discord", "9th", 1, "2"]],
    },
  };

  const ROLE_NAME = { top: "Top", jng: "Jungle", mid: "Mid", bot: "Bot", sup: "Support", flex: "Flex", coach: "Coach" };
  const ROLE_HANGUL = { top: "탑", jng: "정글", mid: "미드", bot: "원딜", sup: "서폿", flex: "플렉스", coach: "감독" };

  // The role icons, as built (src/rift/RoleIcon.tsx): 16 units square, three tones a, b, c. They stay.
  const ROLE_PATHS = {
    top: (a, b, c) => `<path fill="${a}" d="M1 1h14l-3 3H4v8l-3 3z"/><rect fill="${b}" x="6" y="6" width="4" height="4"/><path fill="${c}" d="M15 6v9H6l3-3h3V9z"/>`,
    bot: (a, b, c) => `<path fill="${a}" d="M15 15H1l3-3h8V4l3-3z"/><rect fill="${b}" x="6" y="6" width="4" height="4"/><path fill="${c}" d="M1 10V1h9L7 4H4v3z"/>`,
    mid: (a, b, c) => `<path fill="${a}" d="M11 1h4v4L5 15H1v-4z"/><path fill="${c}" d="M1 1h6L4 4H4v3L1 10zM15 15H9l3-3v-3l3-3z"/>`,
    jng: (a) => `<path fill="${a}" d="M3 1c2 4 2 9 5 14C6 10 6 6 3 1zM8 1c1 4 1 8 1 11 1-3 2-7-1-11zM13 1c-1 3-2 6-2 9 2-2 3-6 2-9z"/>`,
    sup: (a) => `<path fill="${a}" d="M8 3l2 2-2 9-2-9zM1 4h5l1 2-2 2zM15 4h-5l-1 2 2 2zM6 2l2-1 2 1-2 1z"/>`,
    coach: (a) => `<rect fill="none" stroke="${a}" stroke-width="1.6" x="2" y="3" width="12" height="10"/><path fill="none" stroke="${a}" stroke-width="1.4" d="M5 7h6M5 10h4"/>`,
    flex: (a) => `<path fill="none" stroke="${a}" stroke-width="1.4" d="M8 1l2 5h5l-4 3 2 6-5-4-5 4 2-6-4-3h5z"/>`,
  };
  /** A role's icon as an SVG string. a is its main tone, b and c the two quieter ones. */
  const roleIcon = (slot, size, a, b, c) => `<svg viewBox="0 0 16 16" width="${size}" height="${size}" role="img" aria-label="${ROLE_NAME[slot]}">${ROLE_PATHS[slot](a, b || a, c || a)}</svg>`;

  // The fact marks (approved/home, What binds 7), 24 units square, drawn in currentColor.
  const MARK = {
    bought: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    sold: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.900 6.600 19.800l1.100-6.100L3.200 9.400l6.100-.8z" fill="currentColor"/>',
    flop: '<path d="M3 7l6 6 4-4 8 8M21 11v6h-6"/>',
    warn: '<path d="M12 3 22 20H2z" fill="#F2C230" stroke="#16181B" stroke-linejoin="round"/><path d="M12 9v6M12 17v1.500" stroke="#16181B"/>',
  };
  const mark = (name, size) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${MARK[name]}</svg>`;

  window.HOME = {
    region,
    data: DATA[region],
    teamColour: TEAMS[region],
    crest: (code) => ART + "crests/" + code + ".svg",
    shirt: (code) => ART + "shirts/" + code + ".svg",
    ROLE_NAME, ROLE_HANGUL, roleIcon, mark,
    riot: 'Flol was created under Riot Games\' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.',
  };
  document.documentElement.classList.add(region);
})();

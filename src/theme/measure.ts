// The core layer's heights, widths and rules (core.ts), in a file of their own: each page's parts add theirs here.

/** Heights, widths and rules, in px. */
export const measure = {
  rule: 1,
  ruleHeavy: 2,
  /** The rule under the page you are on, and over a page's main object. */
  ruleBold: 3,
  /** A table row and a form field. */
  row: 40,
  /** The smallest target on the desk. */
  target: 24,
  /** The smallest target on a phone (plate.md, Accessibility). */
  targetPhone: 44,
  /** A phone: a window this wide or narrower (approved/pick-team/arena.html). A media query can't read a
   *  token, so each writes it out; theme.test.ts checks every one is this. */
  phone: 600,
  /** A window narrower than the desk's top bar, as 200% zoom on a 1440 screen (720): Pick Team
   *  takes one column. Written out in each media query, as `phone` is. */
  narrow: 1000,
  /** A window narrower than the top bar's one row: the pages drop to a row of their own under it, and on a phone to
   *  four and More (plate.md, The phone). Written out in each media query, as `phone` is. */
  barWrap: 1240,
  /** A phone's tile on the Rift (WeekRift.tsx; approved/points/, approved/landing/): the Flex's and Coach's icon, the
   *  shirt, the name and the foot. The rest of a tile is a share of the Rift (core.ts). */
  weekTileIconPhone: 14,
  weekTileShirtPhone: 44,
  weekTileNamePhone: 24,
  weekTilePointsPhone: 26,
  /** The Rift at its widest on Points and Pick Team (approved/points/, approved/pick-team/); a bench row beside it and its shirt's tile. */
  weekRift: 620,
  benchRow: 88,
  benchRowTile: 56,
  /** The landing page (approved/landing/): the Rift; the pitch's name, its sentence at its widest and its column at its
   *  widest; the filled key, and on a phone; a crest; the least width the steps stand four in a row at, and two, the longest name whole; a step's picture, and on a phone; a shirt in the squad's nine and
   *  its slot's strip; a slot's column among the starters, a rank's in the league, a step's first and last line; when picking opens and the foot strip, each one's countdown, and on a phone; the backdrop. */
  landingRift: 600,
  landingTitle: 74,
  landingSay: 520,
  landingPitch: 688,
  landingKeyW: 340,
  landingKeyH: 64,
  landingKeyHPhone: 54,
  landingCrest: 58,
  landingFourSteps: 1248,
  landingTwoSteps: 616,
  landingStep: 312,
  landingStepPhone: 320,
  landingCellShirt: 60,
  landingCellSlot: 22,
  landingSlot: 62,
  landingRank: 24,
  landingStepLine: 52,
  landingOpensCount: 58,
  landingOpensCountPhone: 42,
  landingFoot: 132,
  landingFootCount: 62,
  landingFootCountPhone: 44,
  landingBackdropW: 704,
  landingBackdropH: 232,
  landingBackdropPhone: 132,
  landingFootBackdropPhone: 100,
  /** The page at its widest, the foot with it; and the widest page's, Transfers', which is the top bar's on every page (plate.md, Frame). */
  page: 1440,
  pageWide: 1920,
  /** The top bar is 72 high (plate.md, Frame). */
  topBar: 72,
  /** Flol's logo in the top bar, and on a phone (approved/logo/, What binds 2). */
  logo: 24,
  logoPhone: 17,
  /** A page head's figure on its backdrop, at the head's right (approved/stats/). */
  headScene: 452,
  headSceneH: 96,
  /** The biggest figure in a phone's head: Home's countdown, Points' total, your rank on Leagues, Stats' countdown; and
   *  the head's box behind Schedule's deadline there (Craig, 28 Dec 2026: the tops were too big on a phone). */
  headFigurePhone: 40,
  headScenePhoneH: 64,
  /** The phone's foot bar: one row of keys, pinned to the window's foot (approved/home/, 390). */
  footBar: 76,
  /** Home (approved/home/): the head's right side, the middle column, the keys, the week's figures and its rows. */
  homeDue: 620,
  homeSeries: 524,
  homeKeys: 64,
  homeStatus: 140,
  homeNextRow: 48,
  homeFactRow: 56,
  homeFeedRow: 76,
  homeBadge: 40,
  homeBadgePhone: 28,
  homeBackdrop: 232,
  homeBackdropPhone: 132,
  homeFactMark: 24,
  homeNextHead: 40,
  /** The widest Riot's notice runs in the foot. */
  footNotice: 640,
  /** A region's badge in the top bar's switcher, and on a phone. */
  regionBadge: 24,
  regionBadgePhone: 20,
  side: 360,
  /** The one column of a page read down: Settings, Privacy, Terms and the admin section. */
  reading: 960,
  modalSheet: 544,
  /** The live dot. */
  dot: 8,
  /** The Captain's C on a shirt's big tile (CaptainMark.tsx), then beside a name (MarkBadge.tsx). */
  markTile: 40,
  mark: 20,
  roleIcon: 28,
  /** The role icon beside a name in a list (Live). */
  roleIconSmall: 20,
  /** A tag's line. */
  tagLine: 16,
  /** Stats' sticking column: rank, role and name. */
  colName: 244,
  /** A table's last column, holding a row's `›`. */
  goCol: 48,
  /** A table's figure column (W, L, Win %, a move, Now), its price column (Was, Owned), and a roster's role column. */
  colFigure: 72,
  colPrice: 80,
  colRole: 112,
  /** A league table's rank, Overall's Tier (the crest and `Grandmaster`), and points (the week's, the split's, Total) columns. */
  colRank: 64,
  colTier: 152,
  colScore: 120,
  /** A manager's flag (plate.md, A flag): leading a league table's Team · Manager cell, and before the name on the profile. */
  flagRow: 20,
  flagName: 24,
  /** An LEC player's flag (spec/16, Flags): leading his row in the player list and Stats' table, and after his name on his card
   *  (approved/regions/flags-transfers.html, flags-card.html). */
  flagPlayer: 18,
  flagCard: 32,
  /** Profile Points' slot, player and Pts columns. */
  colSlot: 150,
  colPlayer: 230,
  colPts: 60,
  /** Profile Transfers' slot and Pts gained, Out, `→` and In columns. */
  colSwap: 90,
  colOut: 240,
  colArrow: 30,
  colIn: 260,
  /** Leagues' private list scrolls in place past eight leagues: eight rows' height (plate.md, Parts; Craig, 28 Nov 2026). */
  leagueList: 456,
  /** A menu's list: the Admin menu. */
  menuW: 220,
  cardHead: 48,
  /** A lineup card (approved/pick-team/1440-cards.png): its role strip, its portrait and the crest in it
   *  until photos exist, and its two ruled rows. */
  cardStrip: 24,
  cardPhoto: 132,
  crestPortrait: 88,
  cardRow: 32,
  crest: 96,
  /** A crest in a team-only row, beside its code or roster name: Standings and Teams (spec/13, about 40px; Craig, 26 Dec 2026). */
  crestTeamRow: 40,
  /** The crest in a player card's portrait slot, until photos exist. */
  crestSheet: 56,
  /** A crest in Following's feed, and the winner's in a cell of Series' games' row (approved/series/, What binds 3). */
  crestBand: 36,
  crestGame: 28,
  /** A game's row on the player's card under the Rift (approved/points/, What binds 5). */
  rowGame: 32,
  /** The player's card under the Rift (plate.md, The player's card): the crest in its head, Points' first
   *  column (the game, its result and champion), a Transfers series cell and its crest, and its key. */
  crestDock: 32,
  cardGameCol: 280,
  seriesCell: 56,
  crestCell: 24,
  /** Overall's tier crest (plate.md, Colour): 24 wide in a row, 48 on Home's head; 48 by 40, as its drawing. */
  tierCrest: 24,
  tierCrestHome: 48,
  /** Beside the season so far, between the splits (approved/between-splits/). */
  tierCrestLarge: 64,
  cardKey: 120,
  /** A buff's icon (approved/pick-team/, Craig, 19 Nov 2026). */
  buffIcon: 36,
  /** The crest on a tapped player's card: as tall as his name and the line under it (approved/pick-team/). */
  crestCard: 64,
  /** Pick Team's column beside the Rift: the buffs, the bench, then Save (approved/pick-team/). */
  pickColumn: 336,
  /** Save team at the right of Card view's one bar (approved/pick-team/1440-cards.png). */
  pickSave: 304,
  /** Transfers' side column, the player list (approved/transfers/, What binds 8). */
  transfersSide: 424,
  /** A team's bar in Transfers' lists (plate.md, A team's colour). */
  teamBarWide: 6,
  /** Home's stream picker, beside the stream (approved/home/, What binds 2). */
  streamPicker: 296,
  /** A section's head on its band, a card's a step lower, and the strip over a group inside a section (plate.md, Parts). */
  band: 48,
  bandCard: 44,
  /** The bar at the left of the page you are on, in a phone's More (approved/menu.js). */
  moreOn: 4,
  strip: 30,
  /** A panel's grey sub-band over its rows (`Week 3`, `Next`, `Your players`), approved/home/. */
  rowSub: 28,
  /** The line round a shirt at its thinnest (it grows with the shirt, core.ts): 1.5 on a small tile, 2.5 on a big one; the hair of dark inside it. */
  shirtLine: 1,
  shirtHair: 0.6,
  /** The new look's shared parts (approved/home/; plate.md, Parts). A shirt on a tile of its team's colour:
   *  in a starter's slot the tile's height and the shirt across it, and on a phone the tile's width and its
   *  shirt; the small tile of a bench row and the warning bar, which is as tall, and its shirt, which the
   *  bench's tile is as tall as; both on a phone, where the row is as tall as the tile. */
  slotTile: 164,
  slotTilePhone: 70,
  slotShirtPhone: 66,
  rowTile: 52,
  rowShirt: 46,
  rowTilePhone: 56,
  rowShirtPhone: 50,
  /** A starter's slot: its role's line, a series' line and the day's column in it; the slot as a row on a phone. */
  slotRole: 44,
  slotSeries: 34,
  slotDay: 50,
  slotPhone: 78,
  /** A player's news across the foot of his tile (`Not starting`). */
  newsStrip: 30,
  /** The Captain's C in the new look: `markTile` on a starter's tile, this on a phone's; before a fact's word; beside a role's icon in the week's series. */
  markSlotPhone: 24,
  markFact: 22,
  markSeries: 18,
  /** The warning bar's triangle, and its box on a phone. */
  warningSign: 28,
  warningBoxPhone: 38,
  /** A row with a big figure (`Free transfers`), and on a phone. */
  figureRow: 50,
  figureRowPhone: 46,
  /** A ruled list row (Home's Leagues), and its move's column. */
  listRow: 52,
  listMove: 76,
  /** The week's series, mirrored about its time: a row, a team code's and the time's. */
  mirrorRow: 46,
  mirrorCode: 50,
  mirrorTime: 72,
  /** The Overall line's tier crest, on Home's head and on a phone. */
  overallCrest: 106,
  overallCrestPhone: 50,
  /** The new look's parts from Pick Team (approved/pick-team/; plate.md, Parts). The short starter slot: its role's
   *  line, its tile and the shirt across it, a series' line, the price's line, how far a tapped slot rises;
   *  as a row on a phone, with its icon's column, its tile and its shirt; laid on its side on the bench, with its tile. */
  slotRoleShort: 40,
  slotTileShort: 120,
  slotShirtShort: 112,
  slotSeriesShort: 28,
  slotFigures: 32,
  slotRowShort: 57,
  slotIconShort: 32,
  slotTileShortPhone: 58,
  slotShirtShortPhone: 54,
  /** The room a phone's row keeps for `Season 120` beside his series. */
  slotPtsRoom: 96,
  slotBench: 64,
  /** The narrowest a bench player's row stands beside another on the bench's strip. */
  slotBenchRow: 380,
  /** A page's sides on a phone, which the lineup's bands run past; a page with narrower ones sets its own. */
  pageSidePhone: 16,
  slotBenchTile: 56,
  /** The Captain's C on a short slot's tile, and beside the word where Captain is a state. */
  markShort: 30,
  markState: 28,
  /** The swap mark's square. */
  swapMark: 32,
  /** The short player card: its shirt's tile and the shirt on it, a ruled row, the figure's and the rank's columns, the row of its state and keys. */
  shortCardTile: 104,
  shortCardShirt: 96,
  shortCardRow: 46,
  shortCardFigure: 70,
  shortCardRank: 110,
  shortCardFoot: 58,
  /** A buff's row, its icon's tile, and the tile in a phone's cell. */
  buffRow: 76,
  buffBox: 52,
  buffCellIcon: 32,
  /** The save bar pinned to the window's foot, its filled key, and a phone's one row there. */
  saveBar: 72,
  saveKey: 380,
  /** The filled key where the bar lists the swaps beside it. */
  saveKeyShort: 260,
  footRow: 54,
  /** The week's series a column a day: a row, the time's column, and the least a day's column stands across. */
  mirrorRowShort: 34,
  mirrorTimeShort: 56,
  mirrorColumn: 180,
  /** Pick Team (approved/pick-team/): the card's column at the right with the rule's room, and the least it narrows
   *  to; the least its seven slots stand across in one row; the head's deadline, and its backdrop on a phone. */
  pickCard: 380,
  pickCardMin: 320,
  pickStage: 912,
  pickDue: 355,
  pickBackdrop: 452,
  pickBackdropPhone: 150,
  pickBackdropPhoneH: 46,
  /** The quiet key (approved/front-door/): its plus or cross on the tint, and its height beside a slot's price. */
  quietKey: 40,
  quietKeySlot: 34,
  /** An empty slot: as tall as a picked one, and the role's icon large in the place the shirt goes. */
  slotEmpty: 334,
  slotEmptyIcon: 60,
  /** The front door (approved/front-door/): the head's deadline; a crest in Your team. */
  doorDue: 355,
  doorCrest: 30,
  /** Points (approved/points/): Overall's crest in Leagues; the head, and the total's row in a narrower window; the head
   *  of a player's week and the shirt on its tile, and both on a phone; the line under it; the least a day of the week's series takes with its scores in. */
  overallCrestCompact: 56,
  pointsHead: 96,
  pointsTotal: 80,
  pointsCardHead: 76,
  pointsCardShirt: 70,
  pointsCardHeadPhone: 56,
  pointsCardShirtPhone: 50,
  pointsCardLine: 46,
  mirrorColumnResults: 152,
  liveDot: 7,
  /** Points' own rows: Your week's and its two figures; a league's; a game's number, a win's or a loss's square (the cards' too) and a game's points. */
  pointsPick: 42,
  pointsPickPoints: 40,
  pointsPickOwned: 54,
  pointsLeague: 58,
  pointsGameNo: 26,
  pointsGameResult: 28,
  pointsGamePoints: 36,
  /** A game's or a series' points on their tile, at its narrowest. */
  pointsTile: 36,
  pointsTilePhone: 28,
  /** The same square in a team's last five (Standings). */
  resultSmall: 20,
  /** What a team keeps on a phone's Standings, its crest, bar and code, before its last five give way. */
  scheduleTeamPhone: 98,
  /** A roster's price, at its row's end. */
  rosterPrice: 84,
  /** The player card (approved/player-card/): the sheet it opens as at 1440, and the rail beside its tabs; the crest by
   *  his role (spec/13); the head figure's box and the backdrop behind it, and both on a phone; a week's series in
   *  History; the tab row; a Season line on a phone; the columns History and Past seasons share (the series, the games,
   *  K D A, the week's price or Per game, the points), and each on a phone; on a phone the pinned top row, the act row
   *  at the foot, and the shirt's tile and the shirt on it. */
  playerCard: 1184,
  playerCardRail: 364,
  playerCardCrest: 26,
  playerCardHero: 104,
  playerCardHeroPhone: 96,
  playerCardBackdrop: 88,
  playerCardSeriesRow: 34,
  playerCardTabs: 46,
  playerCardLinePhone: 38,
  playerCardColSeries: 196,
  playerCardColGames: 84,
  playerCardColKda: 124,
  playerCardColAside: 92,
  playerCardColPts: 64,
  playerCardColSeriesPhone: 120,
  playerCardColGamesPhone: 54,
  playerCardColKdaPhone: 74,
  playerCardColAsidePhone: 84,
  playerCardColPtsPhone: 44,
  playerCardTop: 52,
  playerCardFoot: 56,
  playerCardTilePhone: 72,
  playerCardShirtPhone: 66,
  /** Pick Team's Rift view: the room above the Rift on the first screen (the top bar, the head, the lineup's band and
   *  the gaps), and where the top bar and the head each take a second row; the least it shrinks to in a short window,
   *  where a tile's words still fit; the bench's column beside it at its least. */
  pickRiftTop: 268,
  pickRiftTopNarrow: 356,
  pickRiftLeast: 480,
  pickBench: 256,
  /** The bench beside the Rift on Points at its least: a live series' score and `Live` after the longest code. */
  pointsBench: 300,
  /** Help (approved/help/): the head on a phone and its backdrop; the tabs' line, which a section's head is as tall
   *  as; the Help menu and a line of it; Flol in 60 seconds' name and lit columns, a row, the slots' icons and their
   *  run; a table's name column; the widest a paragraph runs. */
  helpHeadPhone: 50,
  helpBackdropPhone: 190,
  helpBar: 68,
  helpMenu: 452,
  helpMenuRow: 50,
  helpMenuRowPhone: 48,
  helpFactName: 190,
  helpFactFigure: 208,
  helpFactFigurePhone: 104,
  helpFactRow: 56,
  helpSlotIcon: 22,
  helpSlots: 408,
  helpNamed: 220,
  helpProse: 780,
  helpCrestPhone: 54,
  /** Rules (approved/help/, What binds 8 to 14): the side list; the widest a paragraph runs; a role's icon among the
   *  squad's, and on a phone; a shirt's or a buff's tile beside its sum, and on a phone; a bench example's icon; a buff's
   *  label column; a game's box; the scoring tables' name, most and points columns, and on a phone; a tier's crest. */
  helpSide: 232,
  helpRuleProse: 680,
  helpRoleIcon: 44,
  helpRoleIconPhone: 32,
  helpSumTile: 88,
  helpSumTileH: 72,
  helpSumShirt: 64,
  helpSumTilePhone: 64,
  helpSumTileHPhone: 56,
  helpSumShirtPhone: 50,
  helpSubIcon: 28,
  helpBuffLabel: 92,
  helpGame: 84,
  helpGameH: 80,
  helpMost: 120,
  helpMostPhone: 88,
  helpPts: 88,
  helpPtsPhone: 64,
  helpCrest: 76,
  /** Series (approved/series/, What binds 1, 2 and 16). The head: the back link's row, the teams' row and a crest in
   *  it (each on a phone too), the box the figures stand in, the score's and a code's type size, the dash between the
   *  figures, the score's least width, the backdrop's box (and its height on a phone), the rule of team colour under it. */
  seriesHeadCrumb: 46,
  seriesHeadRow: 164,
  seriesHeadRowPhone: 88,
  seriesHeadCrest: 150,
  seriesHeadCrestPhone: 84,
  seriesHeadFigure: 120,
  seriesHeadScore: 138,
  seriesHeadScorePhone: 76,
  seriesHeadCode: 60,
  seriesHeadDash: 38,
  seriesHeadScoreBox: 400,
  seriesHeadBackdropW: 704,
  seriesHeadBackdropH: 210,
  seriesHeadBackdropPhone: 124,
  /** Series: the games' row, a cell of it on a phone (and with two lines a game), the winner's crest there; You's box;
   *  a name's chip. */
  seriesGames: 64,
  seriesGamePhone: 52,
  seriesGameTall: 72,
  seriesGameCrestPhone: 30,
  seriesYouW: 62,
  seriesYouH: 42,
  seriesChip: 28,
  /** Series, Events (What binds 7 and 18): an event's row, its spine, a side's count (and on a phone, where the event
   *  is a strip), the coaches' strip, a mark and its square. */
  seriesEventRow: 44,
  seriesEventSpine: 196,
  seriesEventCount: 72,
  seriesEventCountPhone: 48,
  seriesEventStrip: 44,
  seriesMark: 22,
  seriesSquare: 30,
  /** Series, Player stats (What binds 11 to 14): a role's row, the head row, the room at each end of a row, the spine
   *  and its icon, a total's column, the least a name's place holds, a game's column (and where a side
   *  has more than three) and its square; an opened row's lines, one of them, its K/D/A and the game's name between the sides. */
  seriesStatsRow: 44,
  seriesStatsHead: 36,
  seriesStatsEnd: 36,
  seriesStatsSpine: 112,
  seriesStatsIcon: 24,
  seriesStatsTotal: 64,
  seriesStatsName: 148,
  seriesStatsGame: 64,
  seriesStatsGameLong: 52,
  /** The columns beside a name: his effective ownership with who to root for under it, and the two apart before a series starts. */
  seriesStatsCol: 56,
  seriesStatsColWide: 96,
  seriesStatsPtsW: 48,
  seriesStatsMore: 760,
  seriesStatsLine: 44,
  seriesStatsKda: 76,
  /** The same on a narrow window (What binds 19): a row, its head, the spine, a total's column, a game's small square,
   *  an opened row's K/D/A, points and game's name. */
  seriesStatsRowPhone: 68,
  seriesStatsHeadPhone: 26,
  seriesStatsSpinePhone: 28,
  seriesStatsTotalPhone: 42,
  seriesStatsPtsPhoneW: 25,
  seriesStatsPtsPhoneH: 20,
  seriesStatsKdaPhone: 44,
  seriesStatsLinePtsPhone: 28,
  /** Settings (approved/settings/): the team's head, its slanted block on a phone, its crest and the country's flag; a padlock;
   *  a section's row and its key; the save bar pinned to the window's foot, its Save key, and the room at its right that
   *  Reset stands before. Each then on a phone. */
  settingsHead: 184,
  settingsSlatPhone: 106,
  settingsCrest: 136,
  settingsCrestPhone: 72,
  settingsFlag: 36,
  settingsFlagPhone: 24,
  settingsLock: 18,
  settingsLockPhone: 15,
  settingsRow: 72,
  settingsRowPhone: 60,
  settingsSaveBar: 72,
  settingsSaveBarPhone: 54,
  settingsSaveKey: 380,
  settingsSaveKeyH: 48,
  settingsSaveSide: 404,
  /** How an account signs in, its square and its logo; what stands before a list's words on a bar. */
  providerMark: 28,
  providerLogo: 18,
  selectMark: 36,
  /** Stats (approved/stats/): the deadline at the head's right; the tabs' row, and on a phone; the list's head and
   *  a row; a crest in a row; each column, the three widths a line's count takes among them; then the phone: the
   *  deadline's band, a role's cell in the strip, a row and its price and move, the least a filter's key is
   *  across (four fit the picture's 390), and an opened row's pair. */
  statsDue: 355,
  statsBar: 68,
  statsBarPhone: 46,
  statsHead: 40,
  statsRow: 44,
  statsColRank: 40,
  statsColRole: 34,
  statsColName: 308,
  statsColPrice: 84,
  statsColMove: 62,
  statsColOwned: 66,
  statsColPts: 80,
  statsColGames: 60,
  statsColCount: 44,
  statsColCountMid: 76,
  statsColCountWide: 88,
  statsPhoneBand: 48,
  statsPhoneRow: 62,
  statsPhonePrice: 53,
  statsPhoneMove: 44,
  statsPhoneKey: 82,
  statsPhonePair: 30,
  /** Leagues (approved/leagues/): the side column; the head's league name and figure on the backdrop, and the head on a
   *  phone; a key in the league's header and the two under the list; a table's row, its head row and its Rank, move,
   *  Captain, week and Total columns, the Captain's with no crest, a team's and the least it keeps, the table's width past which a tier's word and then a
   *  Captain's crest have room, a podium square and that crest; a row of
   *  two lines on a phone, its rank column and its flag; a league's row in the list, its mark's box and its flag, both
   *  on a phone too; and eight list rows' height, past which the private leagues scroll in place, at each size. */
  leaguesSide: 380,
  leaguesScene: 355,
  leaguesHeadPhone: 64,
  leaguesKey: 44,
  leaguesKeys: 56,
  leaguesRow: 46,
  leaguesHeadRow: 34,
  leaguesRank: 40,
  leaguesMove: 62,
  leaguesCaptain: 236,
  leaguesCaptainBare: 172,
  leaguesWeek: 76,
  leaguesTotal: 96,
  leaguesName: 290,
  leaguesNameLeast: 128,
  leaguesTierRoom: 934,
  leaguesCrestRoom: 830,
  leaguesPod: 28,
  leaguesCrest: 28,
  leaguesSupports: 190,
  leaguesSupportsPhone: 84,
  leaguesRowPhone: 50,
  leaguesRankPhone: 38,
  leaguesFlagPhone: 18,
  leaguesListRow: 100,
  leaguesListMark: 52,
  leaguesListCrest: 42,
  leaguesListFlag: 42,
  leaguesListMarkPhone: 36,
  leaguesListCrestPhone: 30,
  leaguesListFlagPhone: 30,
  leaguesListScroll: 800,
  leaguesListScrollPhone: 352,
  /** The manager profile (approved/profile/). The head: its right side, the week's figures and their backdrop (and
   *  on a phone), Follow, the Overall line's crest. The tabs' row, and on a phone. A slot: its role's line, its tile
   *  and the shirt on it, the points' line, a series' line and the day's column in it. The bench's row and its label's
   *  column. A cheer's row and its label's column; a league's row. */
  profileFigures: 560,
  profileStatus: 116,
  profileStatusPhone: 112,
  profileBackdrop: 136,
  profileBackdropPhone: 122,
  profileKey: 64,
  profileCrest: 76,
  profileTabs: 68,
  profileTabsPhone: 46,
  profileTile: 110,
  profileShirt: 104,
  profileCheer: 87,
  profileCheerKind: 62,
  profileLeague: 58,
  /** Live (approved/live/): the panel's column beside the stream; the head's total with Average and Highest and, in
   *  three figures, its size, and both on a phone; the score's block and its crests, and on a phone; a finished game's
   *  winner; a crest on the video, and on a phone; the next series' crest, the countdown between the two and its box,
   *  and on a phone; a player's row and, under it, the strip of the game he is playing. */
  liveSide: 420,
  liveStatus: 136,
  liveStatusPhone: 76,
  liveTotalWide: 80,
  liveTotalPhone: 42,
  liveCrest: 64,
  liveCrestPhone: 44,
  liveWinner: 24,
  liveScreenCrest: 92,
  liveScreenCrestPhone: 52,
  liveNextCrest: 120,
  liveNextCrestPhone: 72,
  liveCountW: 400,
  liveCountH: 170,
  liveCountPhone: 90,
  liveRow: 60,
  liveStrip: 28,
  /** A cheer's or a jeer's thumb in a key. */
  cheerMark: 16,
  /** Following (approved/following/): the column beside the feed; a row's key, and on a phone, where a deadline row's
   *  Show is narrower; the favourite team's crest after a manager's name, and the small one, which is a series' and a phone's;
   *  a player's tile and the shirt on it, the tile a phone's, the narrowest phone's in a swap, and the big Captain's, each; the least width a player keeps, and on a phone, and a swap; a buff's
   *  icon; a swap's row, its arrow and its gain's chip; a received cheer's tile and the thumb on it. */
  followingSide: 340,
  followingKey: 152,
  followingKeyPhone: 124,
  followingShowPhone: 80,
  followingCrest: 26,
  followingCrestSmall: 22,
  followingTile: 48,
  followingTileH: 52,
  followingShirt: 44,
  followingTilePhone: 40,
  followingTileHPhone: 44,
  followingShirtPhone: 37,
  followingTileNarrow: 32,
  followingShirtNarrow: 30,
  followingBigTile: 72,
  followingBigTileH: 76,
  followingBigShirt: 66,
  followingBigTilePhone: 60,
  followingBigTileHPhone: 68,
  followingBigShirtPhone: 56,
  followingPlayer: 190,
  followingPlayerPhone: 144,
  followingSwap: 440,
  followingBuff: 28,
  followingSwapRow: 56,
  followingArrow: 16,
  followingChip: 44,
  followingKind: 56,
  followingKindH: 76,
  followingThumb: 28,
  /** Schedule (approved/lck-hub/): the deadline in the head; the tabs' bar; the News
   *  column, a headline's row and its picture; a series row and its record, code, crest and time columns, on
   *  the desk and on a phone. */
  scheduleDue: 355,
  scheduleBar: 68,
  scheduleNews: 340,
  scheduleStory: 119,
  scheduleStoryPhone: 96,
  scheduleThumbW: 96,
  scheduleThumbH: 54,
  scheduleRow: 52,
  scheduleRowPhone: 54,
  scheduleRecord: 36,
  scheduleCode: 66,
  scheduleCodePhone: 46,
  scheduleCrest: 40,
  scheduleCrestPhone: 30,
  scheduleTime: 112,
  scheduleTimePhone: 72,
  /** A series row with its day at its left and no strip over it (Live's), and on a phone. */
  datedRow: 56,
  datedRowPhone: 72,
  /** The line of two teams' colours under a series' head (Series, Live). */
  teamLine: 5,
  /** Standings' table at its narrowest: its figures' columns and room for a team's crest and four-letter code. */
  scheduleStandings: 752,
  /** Compare (approved/compare/): its sheet; a side's tile and the shirt on it, and both on a phone; his team's crest,
   *  and on a phone; his role's icon; Change; the head figures' least room, a Season in three figures, and both sizes
   *  on a phone; the backdrop's box, and its height on a phone; a band on a phone; the lit block's least width, and its
   *  box on a phone; the search's field, and a row's next series, price and points. Then on a phone the
   *  least a line's Total, Per game and Pts keep, the spine giving way to them. */
  compareSheet: 1280,
  compareTile: 152,
  compareShirt: 140,
  compareTilePhone: 64,
  compareShirtPhone: 58,
  compareCrest: 26,
  compareCrestPhone: 22,
  compareRole: 22,
  compareKey: 34,
  compareScore: 372,
  compareFigureLong: 68,
  compareFigurePhone: 72,
  compareFigureLongPhone: 50,
  compareBackdropW: 640,
  compareBackdropH: 190,
  compareBackdropPhone: 100,
  compareBand: 36,
  compareLit: 64,
  compareLitPhone: 42,
  compareLitHigh: 28,
  compareFind: 52,
  compareNext: 104,
  comparePrice: 72,
  comparePoints: 48,
  comparePointsPhone: 36,
  compareLeastTotal: 40,
  compareLeastGame: 34,
  compareLeastPts: 38,
  /** Price changes (approved/price-changes/): a row, and on a phone; the shirt's column, Was, the move, Now and Owned;
   *  the shirt's tile on a phone and the shirt on it. */
  pricesRow: 60,
  pricesRowPhone: 64,
  pricesLead: 64,
  pricesWas: 76,
  pricesMove: 78,
  pricesNow: 92,
  pricesOwned: 74,
  pricesTilePhone: 48,
  pricesShirtPhone: 42,
  /** Transfers (approved/transfers/): a phone narrower than this has no room for seven role cells a thumb can press
   *  inside the page's sides, nor for a countdown with days in it at its full size; a row of the player list, the front door's too, and on a phone. */
  phoneNarrow: 344,
  playerRow: 45,
  playerRowPhone: 54,
  /** A desk no wider than this has room for one swap fewer on the foot's one line (Foot.tsx). */
  transfersSnug: 1439,
  /** The most the swaps take over the foot before they scroll. */
  transfersTray: 360,
  /** The list's columns at their narrowest: price, points, owned and the week's opponents; Team beside the search;
   *  and the list's width under which a row has no shirt. */
  listColPrice: 67,
  listColPoints: 48,
  listColOwned: 48,
  listColWeek: 98,
  listTeam: 160,
  listFixtures: 172,
  listShirts: 560,
  /** The squad at its widest, the list taking the rest. */
  transfersStage: 960,
  /** What stands over the list. */
  transfersOver: 195,
  /** The squad as a list on a desk, Transfers' and the front door's: a player's place, and where there is room for `Flex · Support` on a line; his price and points; his two series, and without
   *  their days where the squad is narrower than `squadClose`, where the page's money closes up too; the bench's strip; and the width
   *  under which his name is smaller and his place has no icon. */
  squadPlaceTight: 84,
  squadPlace: 112,
  squadPlaceWide: 136,
  squadPrice: 68,
  squadPoints: 44,
  squadClose: 676,
  squadBench: 28,
  squadTight: 590,
  /** How hard an opponent is, its box, and a week's column of them (spec/12, Fixture difficulty). */
  difficulty: 18,
  listColRated: 58,
  /** The squad's row on Points: his week with its scores; his total, a Captain's sum before it. */
  rowScores: 190,
  rowTotal: 128,
  /** The tapped player's card: its line of figures. */
  transfersFigures: 47,
  /** A buff as one row under the money, the least width a buff keeps with both side by side, the room its `i` takes, and the box that opens. */
  buffKey: 44,
  buffColumn: 344,
  buffInfoKey: 30,
  buffInfo: 340,
  /** The confirm window (approved/transfers/, What binds 16), and the least it is cut down to. A transfer's shirt tile, for one,
   *  for two or three and, on a phone, for each; a slim row's tile and shirt, and a phone's; the arrow between its halves, and a smaller one. */
  modalConfirm: 760,
  modalConfirmLeast: 480,
  sheetKey: 56,
  tradeTile: 150,
  tradeTileMany: 84,
  tradeTilePhone: 112,
  tradeTileManyPhone: 64,
  tradeSlim: 54,
  tradeSlimPhone: 32,
  tradeArrow: 52,
  tradeArrowMany: 38,
  tradeArrowSlim: 30,
  tradeArrowSlimPhone: 20,
  /** The home page at bare flol.gg (approved/home-page/), whose folder is `chooser`. The hero, how far the leagues' seam moves
   *  over for a squad started, and the height over the hero's foot it is measured from; how far in the second league's words
   *  start, clear of the seam; the hero's title at its largest, and for a squad started; a badge, a smaller one beside a squad
   *  started, and a league's name beside it. */
  chooserHero: 900,
  chooserShift: 210,
  chooserSeam: 165,
  chooserClear: 108,
  chooserTitle: 105,
  chooserTitleBack: 142,
  chooserBadge: 76,
  chooserBadgeBeside: 60,
  chooserName: 44,
  chooserKey: 60,
  /** The strip of shirts: a shirt's tile, and with a squad started; the shirt, each of nine's, and a team's; the
   *  plate with his name, and a team's in the ten teams' two rows, the foot with his points; a player's name at its largest, his points, the role's corner, an empty place's box. */
  chooserTile: 200,
  chooserTileBack: 300,
  chooserShirt: 136,
  chooserShirtBack: 112,
  chooserShirtTeams: 96,
  chooserPlate: 58,
  chooserPlateTeams: 42,
  chooserFoot: 68,
  chooserNick: 17,
  chooserPoints: 38,
  chooserPrice: 17,
  chooserRole: 36,
  chooserRoleIcon: 22,
  chooserEmpty: 52,
  /** The three steps: the Rift beside them, a step's number and its column, its name, a game's square, a league's row, the Captain's total. */
  chooserRift: 600,
  chooserStep: 78,
  chooserStepNo: 64,
  chooserStepName: 34,
  chooserNine: 62,
  chooserGame: 42,
  chooserRank: 38,
  chooserTotal: 38,
  /** The week's series: how far apart the two leagues stand, a series' row, its crests, its time's column and a team's code. */
  chooserApart: 224,
  chooserSeries: 96,
  chooserCrest: 60,
  chooserWhen: 118,
  chooserCode: 28,
  /** The same where the leagues stand closer, in a window narrower than the top bar's one row. */
  chooserApartNarrow: 176,
  chooserCrestNarrow: 48,
  chooserWhenNarrow: 92,
  chooserCodeNarrow: 20,
  /** One league over the other, from a narrow window down: a tile, a shirt, and each on a phone. */
  chooserTileNarrow: 132,
  chooserShirtNarrow: 120,
  chooserCut: 34,
  chooserBadgePhone: 34,
  chooserNamePhone: 26,
  chooserKeyPhone: 50,
  chooserTilePhone: 72,
  chooserTileBackPhone: 70,
  chooserShirtPhone: 62,
  chooserShirtTeamsPhone: 42,
  chooserPlatePhone: 36,
  chooserPlateTeamsPhone: 22,
  chooserFootPhone: 32,
  chooserPointsPhone: 20,
  chooserRolePhone: 20,
  chooserRoleIconPhone: 14,
  chooserStepPhone: 44,
  chooserStepNoPhone: 34,
  chooserStepNamePhone: 24,
  chooserRankPhone: 44,
  chooserSeriesPhone: 78,
  /** The backdrops: the first league's brush and the second's bands, and each on a phone. */
  chooserBrushW: 1300,
  chooserBrushH: 400,
  chooserBandsH: 560,
  chooserBrushWPhone: 620,
  chooserBrushHPhone: 200,
  chooserBandsHPhone: 300,
  /** The playoffs pop-up (approved/playoffs-popup/): the box; a team's tile, one with more than six in the row, the shirt
   *  on it and the plate under it with its crest; the head's backdrop; the big figures; the shirts beside the most from
   *  one team, their tile and the shirt; the keys; and each on a phone. */
  modalPoster: 1040,
  posterTile: 216,
  posterTileMany: 184,
  posterTilePhone: 124,
  posterTileManyPhone: 112,
  posterShirt: 160,
  posterShirtPhone: 86,
  posterShirtMany: 128,
  posterShirtManyPhone: 74,
  posterPlate: 48,
  posterPlatePhone: 32,
  posterCrest: 36,
  posterCrestPhone: 24,
  posterBackdropW: 1240,
  posterBackdropH: 420,
  posterBackdropUp: 130,
  posterBackdropLeft: 120,
  posterBackdropWPhone: 760,
  posterBackdropHPhone: 340,
  posterBackdropUpPhone: 70,
  posterBackdropLeftPhone: 160,
  posterFigure: 80,
  posterThree: 92,
  posterThreeH: 84,
  posterThreeShirt: 76,
  posterThreePhone: 72,
  posterThreeHPhone: 68,
  posterThreeShirtPhone: 60,
  posterKey: 60,
  posterKeyPhone: 52,
  /** The sign-up windows (approved/sign-up/): the head, and lower in a short window; the slanted block at its left with the
   *  favourite team's crest; a tile of the nine, its shirt and its plate, and the gap before the bench; a sign-in key and its
   *  logo; a team in the choice of ten and its crest; the country; and each on a phone. */
  signUpHead: 232,
  /** The most it can be; the one above is set lower on the page in a short window or on a phone. */
  signUpHeadTall: 232,
  signUpHeadLow: 160,
  /** The window less this is the head's height, between its two: in a window 820 tall or more it is its full height. */
  signUpHeadLess: 588,
  signUpHeadPhone: 152,
  teamHeadSlat: 226,
  teamHeadSlatPhone: 90,
  signUpCrest: 172,
  signUpCrestPhone: 74,
  signUpTile: 88,
  signUpTilePhone: 72,
  signUpShirt: 78,
  signUpShirtPhone: 64,
  signUpPlate: 44,
  signUpProvider: 72,
  signUpProviderPhone: 60,
  signUpLogo: 28,
  teamTile: 84,
  teamTilePhone: 74,
  teamTileCrest: 46,
  teamTileCrestPhone: 40,
  signUpCountry: 320,
} as const;

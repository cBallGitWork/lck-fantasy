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
  /** A week on the Rift (WeekRift.tsx; approved/points/, approved/landing/): a tile, its role's strip, its shirt's
   *  box and the shirt, its name's two lines and its points; then on a phone's Rift. */
  weekTile: 108,
  weekTileRole: 26,
  weekTileBox: 58,
  weekTileShirt: 60,
  weekTileName: 38,
  weekTilePoints: 36,
  /** Points' own (approved/points/, What binds 19): the points over the week's opponents; the Flex's and Coach's icon on a phone. */
  weekTileFoot: 46,
  weekTileIconPhone: 14,
  weekTilePhone: 88,
  weekTileBoxPhone: 56,
  weekTileShirtPhone: 44,
  weekTilePointsPhone: 22,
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
  /** The page at its widest, the top bar and the foot with it (plate.md, Frame). */
  page: 1440,
  /** The top bar is 72 high (plate.md, Frame). */
  topBar: 72,
  /** Flol's logo in the top bar, and on a phone (approved/logo/, What binds 2). */
  logo: 24,
  logoPhone: 17,
  /** A page head's figure on its backdrop, at the head's right (approved/stats/). */
  headScene: 452,
  headSceneH: 96,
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
  homeBadgePhone: 34,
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
  /** The C on a Rift tile. */
  mark: 20,
  /** The C in the head of the player's card under the Rift (approved/points/). */
  markDock: 24,
  roleIcon: 28,
  /** The role icon beside a name in a list (Live). */
  roleIconSmall: 20,
  shirtW: 56,
  shirtH: 50,
  /** The shirt in a player's panel. */
  shirtSmallW: 40,
  shirtSmallH: 36,
  /** The Rift is square, as big as the first screen allows, at the main column's left (Craig, 19 Nov 2026),
   *  940 a side at most, as the approved picture (docs/design/approved/pick-team/). Tiles stand at shares
   *  of it, and its tiles size with it (`share`). */
  rift: 940,
  /** The room above the Rift on the first screen: the top bar and the title line; the Rift fits under it. */
  riftTop: 168,
  /** A Rift narrower than this is a phone's: its tiles take the phone's sizes and places. */
  riftPhone: 480,
  /** A bench tile, off the Rift: the Rift's own tile at the picture's 1440 Rift. */
  tileW: 96,
  tileCardH: 84,
  shirtTile: 64,
  /** A tile on a phone's Rift, and its card and kit (approved/pick-team/390.png). */
  tileWPhone: 78,
  tileCardHPhone: 60,
  shirtTilePhone: 44,
  /** The Captain's C past a Rift tile's top right corner: 40 across on a desk, 28 on a phone. */
  markTile: 40,
  markTilePhone: 28,
  /** A player's news: the yellow warning triangle on his tile's role strip. */
  newsFlag: 16,
  /** The round of a tile's card, FPL's one rounded shape (Craig, 16 Nov 2026). */
  tileRadius: 6,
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
  /** A league table's rank, Overall's Tier (the crest and `Grandmaster`), Captain, and points (the week's, the split's, Total) columns. */
  colRank: 64,
  colTier: 152,
  colCaptain: 152,
  colScore: 120,
  /** A manager's flag (plate.md, A flag): leading a league table's Team · Manager cell, and before the name on the profile. */
  flagRow: 20,
  flagName: 24,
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
  /** A crest beside a team code: in a player's panel. */
  crestSmall: 20,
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
  /** A buff's gold icon (approved/pick-team/, Craig, 19 Nov 2026). */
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
  slotDay: 38,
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
  /** A bench row's role column on a phone, so the tiles line up. */
  benchRolePhone: 88,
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
   *  line, its tile and the shirt across it, a series' line, the Form and price line, how far a tapped slot rises;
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
  /** A buff's row, the box its icon sits in, and the icon in it and in a phone's cell. */
  buffRow: 76,
  buffBox: 52,
  buffRowIcon: 30,
  buffCellIcon: 22,
  /** The save bar pinned to the window's foot, its filled key, and a phone's one row there. */
  saveBar: 72,
  saveKey: 380,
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
  /** Transfers' slots, picked or sold: his series on one line. */
  slotBrief: 287,
  slotEmptyIcon: 60,
  /** The front door (approved/front-door/): the player list's column with the rule's room, the least it narrows to,
   *  and what the window keeps for the seven slots, the page's sides and the gap before the list gives way; the head's
   *  deadline; a row of the list; a role's chip, a picker and the search, and a chip on a
   *  phone; a picker's caret; a crest in Your team. */
  doorList: 380,
  doorListMin: 320,
  doorRest: 986,
  doorDue: 355,
  doorRow: 54,
  doorField: 44,
  doorChipPhone: 58,
  doorCaretW: 10,
  doorCaretH: 7,
  doorCrest: 30,
  /** Points (approved/points/): the Overall line's crest under the page's name; the head's right side, and in a narrower window, the total's row on its backdrop and the backdrop behind it,
   *  both on a phone; the head of a player's week and the shirt on its tile; a game's row, the heads over the games
   *  and a series' head; Your week's row, its word's column and its two figures', and the three where it has less room; a league's row; a game's number, result square, champion
   *  and K D A columns, and its points'. */
  overallCrestCompact: 76,
  pointsWeek: 648,
  pointsWeekNarrow: 440,
  pointsStatus: 116,
  pointsBackdrop: 136,
  pointsStatusPhone: 112,
  pointsBackdropPhone: 122,
  pointsCardHead: 72,
  pointsCardShirt: 66,
  pointsGame: 38,
  /** Points' Rift view (approved/points/, What binds 18 to 22): the Rift; the head of a player's week beside it and the
   *  shirt on its tile, and on a phone; the Captain's row; a bench cell and its shirt's tile; a phone's row of the total, and the backdrop behind it. */
  pointsRift: 620,
  pointsRiftHead: 76,
  pointsRiftShirt: 70,
  pointsRiftHeadPhone: 56,
  pointsRiftShirtPhone: 50,
  pointsRiftCaptain: 46,
  pointsRiftBench: 88,
  pointsRiftTile: 64,
  pointsRiftStatusPhone: 92,
  pointsRiftBackdropPhone: 108,
  liveDot: 7,
  pointsPick: 42,
  pointsPickFact: 92,
  pointsPickPoints: 40,
  pointsPickOwned: 54,
  pointsPickFactSmall: 80,
  pointsPickPointsSmall: 30,
  pointsPickOwnedSmall: 44,
  pointsLeague: 58,
  pointsGameNo: 26,
  pointsGameResult: 28,
  pointsGameChampion: 92,
  pointsGameKda: 64,
  pointsGamePoints: 30,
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
  /** Pick Team's Rift view: the room above the Rift on the first screen (the top bar, the head, the rule and a gap clear
   *  of the save bar), and where the top bar and the head each take a second row; the least it shrinks to in a short
   *  window, where a phone's tiles still stand at full size; the bench's column beside it, two tiles side by side. */
  pickRiftTop: 204,
  pickRiftTopNarrow: 292,
  pickRiftLeast: 356,
  pickBench: 256,
  /** Help (approved/help/): the head on a phone and its backdrop; the tabs' line, which a section's head is as tall
   *  as; the Help menu and a line of it; Flol in 60 seconds' name and lit columns, a row, the slots' icons and their
   *  run; a table's name column; a rule's row; a scoring table's figure columns; the widest a paragraph runs;
   *  Ranks' crest, its first column, a row and a tier's bar. */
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
  helpRule: 60,
  helpRulePhone: 52,
  helpScoreCol: 150,
  helpScoreColPhone: 58,
  helpProse: 780,
  helpRuleProse: 640,
  helpCrest: 112,
  helpCrestPhone: 44,
  helpTierHead: 124,
  helpTierRow: 52,
  helpTierBar: 6,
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
  seriesHeadRule: 5,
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
  seriesEventRow: 60,
  seriesEventSpine: 196,
  seriesEventCount: 72,
  seriesEventCountPhone: 48,
  seriesEventStrip: 44,
  seriesMark: 22,
  seriesSquare: 36,
  /** Series, Player stats (What binds 11 to 14): a role's row, the head row, the room at each end of a row, the spine
   *  and its icon, a total's column, the least a name's place holds, a shirt's tile and the shirt, a game's column (and where a side
   *  has more than three) and its square; an opened row's lines, one of them, its K/D/A and the game's name between the sides. */
  seriesStatsRow: 64,
  seriesStatsHead: 36,
  seriesStatsEnd: 36,
  seriesStatsSpine: 84,
  seriesStatsIcon: 26,
  seriesStatsTotal: 88,
  seriesStatsName: 148,
  seriesStatsTile: 64,
  seriesStatsShirt: 52,
  seriesStatsGame: 72,
  seriesStatsGameLong: 52,
  seriesStatsPtsW: 48,
  seriesStatsPtsH: 36,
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
  /** Settings (approved/settings/): a field's label column; the team name's field and its height; the tabs' row; the
   *  favourite team's crest and the country's flag; the save bar pinned to the window's foot, its Save key, and the
   *  room at its right that Reset stands before; the padlock of a locked field. Each then on a phone. */
  settingsLabel: 300,
  settingsField: 520,
  settingsFieldH: 56,
  settingsFieldHPhone: 52,
  settingsTabs: 68,
  settingsTabsPhone: 46,
  settingsCrest: 48,
  settingsCrestPhone: 40,
  settingsFlag: 66,
  settingsFlagPhone: 54,
  settingsSaveBar: 72,
  settingsSaveBarPhone: 54,
  settingsSaveKey: 380,
  settingsSaveKeyH: 48,
  settingsSaveSide: 404,
  settingsLock: 18,
  /** Stats (approved/stats/): the deadline at the head's right; the tabs' row, and on a phone; the list's head and
   *  a row; a crest in a row; each column, the three widths a line's count takes among them; then the phone: the
   *  deadline's band, a role's cell in the strip, a row and its price, move and Form, the least a filter's key is
   *  across (four fit the picture's 390), and an opened row's pair. */
  statsDue: 355,
  statsBar: 68,
  statsBarPhone: 46,
  statsHead: 52,
  statsRow: 46,
  statsCrest: 24,
  statsColRank: 46,
  statsColRole: 34,
  statsColName: 252,
  statsColPrice: 78,
  statsColMove: 66,
  statsColForm: 58,
  statsColOwned: 70,
  statsColPts: 84,
  statsColGames: 66,
  statsColCount: 48,
  statsColCountMid: 76,
  statsColCountWide: 92,
  statsPhoneBand: 58,
  statsPhoneRole: 58,
  statsPhoneRow: 62,
  statsPhonePrice: 53,
  statsPhoneMove: 44,
  statsPhoneForm: 62,
  statsPhoneKey: 82,
  statsPhonePair: 30,
  /** Leagues (approved/leagues/): the side column; the head's league name and figure on the backdrop, and the head on a
   *  phone; a key in the league's header and the two under the list; a table's row, its head row and its Rank, move,
   *  Captain, week and Total columns, a team's and manager's and the least it keeps, a podium square and a Captain's crest; a row of
   *  two lines on a phone, its rank column and its flag; a league's row in the list, its mark's box and its flag, both
   *  on a phone too; and eight list rows' height, past which the private leagues scroll in place, at each size. */
  leaguesSide: 380,
  leaguesScene: 355,
  leaguesHeadPhone: 80,
  leaguesKey: 44,
  leaguesKeys: 56,
  leaguesRow: 46,
  leaguesHeadRow: 34,
  leaguesRank: 40,
  leaguesMove: 62,
  leaguesCaptain: 208,
  leaguesCaptainLeast: 150,
  leaguesWeek: 76,
  leaguesTotal: 96,
  leaguesName: 290,
  leaguesNameLeast: 150,
  leaguesPod: 28,
  leaguesCrest: 28,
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
  profileRole: 36,
  profileTile: 110,
  profileShirt: 104,
  profilePoints: 40,
  profileSeries: 27,
  profileDay: 31,
  profileBench: 64,
  profileBenchHead: 150,
  profileCheer: 87,
  profileCheerKind: 62,
  profileLeague: 58,
  /** Live (approved/live/): the panel's column beside the stream; the head's total with Average and Highest, and on
   *  a phone; the scorebug and its crests, and on a phone; a crest on the video, and on a phone; a row of a player in
   *  the live series, in a window narrower than the top bar's one row, and on a phone; a row of the rest of your
   *  week, and on a phone; the shirt tile of a live row and its shirt. */
  liveSide: 420,
  liveStatus: 136,
  liveStatusPhone: 104,
  liveBug: 44,
  liveBugPhone: 32,
  liveCrest: 40,
  liveCrestPhone: 28,
  liveScreenCrest: 92,
  liveScreenCrestPhone: 52,
  liveRow: 88,
  liveRowNarrow: 72,
  liveRowPhone: 62,
  liveRest: 71,
  liveRestPhone: 58,
  liveTile: 64,
  liveShirt: 58,
  /** Following (approved/following/): the column beside the feed; a feed row's lead (the series, or the transfers) and
   *  its key, and the key on a phone; a deadline row's swaps, a swap's row, the player out's column and the gain's chip;
   *  a received cheer's kind, and on a phone. */
  followingSide: 340,
  followingLead: 256,
  followingKey: 128,
  followingKeyPhone: 118,
  followingSwaps: 520,
  followingSwapRow: 34,
  followingSwapOut: 190,
  followingChip: 48,
  followingKind: 62,
  followingKindPhone: 50,
  /** Schedule (approved/lck-hub/): the deadline in the head; the tabs' bar; the News
   *  column, a headline's row and its picture; a series row and its day, record, code, crest and time columns, on
   *  the desk and on a phone, where a day is a thin bar. */
  scheduleDue: 355,
  scheduleBar: 68,
  scheduleNews: 340,
  scheduleStory: 119,
  scheduleStoryPhone: 96,
  scheduleThumbW: 96,
  scheduleThumbH: 54,
  scheduleRow: 56,
  scheduleRowPhone: 54,
  scheduleDay: 92,
  scheduleDayBar: 30,
  scheduleRecord: 36,
  scheduleRecordPhone: 28,
  scheduleCode: 66,
  scheduleCodePhone: 46,
  scheduleCrest: 40,
  scheduleCrestPhone: 30,
  scheduleTime: 112,
  scheduleTimePhone: 72,
  /** Standings' table at its narrowest: its figures' columns and room for a team's crest and four-letter code. */
  scheduleStandings: 752,
  /** One of your starters' role icon beside his series (What binds 8). */
  scheduleRole: 22,
  /** Compare (approved/compare/): its sheet; a side's tile and the shirt on it, and both on a phone; his team's crest,
   *  and on a phone; his role's icon; Change; the head figures' least room, a Season in three figures, and both sizes
   *  on a phone; the backdrop's box, and its height on a phone; the band of the two teams' colours. Then on a phone the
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
  compareBand: 6,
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
   *  inside the page's sides, nor for a countdown with days in it at its full size; a row of the player list. */
  phoneNarrow: 344,
  transfersRow: 65,
  transfersRowPhone: 54,
  /** The tapped player's card as one strip under the squad, its shirt's tile and the shirt in it. */
  transfersStrip: 72,
  transfersStripTile: 64,
  transfersStripShirt: 60,
  /** A buff as one key beside the money, and the most its words take before they run to a second line. */
  buffKey: 52,
  buffKeyWords: 150,
} as const;

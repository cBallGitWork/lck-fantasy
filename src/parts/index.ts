// The shared parts. They never import src/rift: the Rift builds on the parts, not the other way.
// The base styles come first, so a part's own CSS, then a screen's, wins over them. They are loaded here, not in
// main.tsx: a build puts the parts in their own file, which loads before main.tsx's.
// The two faces, served by the site itself: Pretendard in the small pieces a page's letters need, and Unbounded.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "@fontsource-variable/unbounded";
import "../theme/base.css";
export { AppFrame, LiveRegion, useAnnounce, useAnnounceChange, useFocusOnceLoaded } from "./frame/AppFrame";
export { BuffCard, type BuffState, type TransferBuff } from "./display/BuffCard";
export { BuffKey } from "./display/BuffKey";
export { BuffIcon } from "./display/BuffIcon";
export { FactMark, type FactKind } from "./display/FactMark";
export { LineMark, LineSquare, type MarkKind } from "./display/LineMark";
export { Crest } from "./display/Crest";
export { Flag } from "./display/Flag";
export { WarnMark } from "./display/WarnMark";
export { Warning } from "./display/Warning";
export { BankFigure } from "./display/BankFigure";
export { regionTeams, TeamBar, inkOnTeam, teamColour } from "./display/TeamBar";
export { TeamHead } from "./frame/TeamHead";
export { TeamNameBox } from "./controls/TeamNameBox";
export { TeamTiles, type TeamOption } from "./controls/TeamTiles";
export { TeamLine } from "./display/TeamLine";
export { TeamCode } from "./display/TeamCode";
export { Kit } from "./display/Kit";
export { Columns } from "./frame/Columns";
export { LoadingFlol, LoadingPage } from "./frame/LoadingPage";
export { useScreenHere } from "./frame/pages";
export { Redirect, SentToContext, type PlainPage } from "./frame/Redirect";
export { usePageLocation } from "./util/pageLocation";
export { NeedsTeam, SeasonOver } from "./frame/NeedsTeam";
export { tabFromSearch, useAddressTab } from "./util/addressTab";
export { useBackCloses } from "./util/backCloses";
export { useBackToOpener } from "./util/backToOpener";
export { byFileName } from "./util/byFileName";
export { copyText, useCopied, type CopyResult } from "./util/copyText";
export { cx } from "./util/cx";
export { firstClick } from "./util/firstClick";
export { onPressOutside, type PressTarget } from "./util/pressOutside";
export { CountdownFigures } from "./display/CountdownFigures";
export { Deadline } from "./display/Deadline";
export { DEV_STATE_PARAM, useDevState } from "./util/devState";
export { refusalLine, savedOrRefused, type SaveOutcome } from "./util/saveOutcome";
export { ownOf } from "./util/ownOf";
export { useWhenPageFree } from "./util/pageHeld";
export { keepTried, NO_SIGN_IN, signedInBack, SignInProvider, stayOnceClosed, tabStorage, unfinishedSignIn, useSignIn, useZone, type SignIn, type TabStorage } from "./util/signIn";
export { Field } from "./controls/Field";
export { GoLink } from "./controls/GoLink";
export { Hint } from "./display/Hint";
export { LeaveGuard, LeaveSheet, leavesPage } from "./controls/LeaveGuard";
export { GoWord, ArrowLink } from "./controls/ArrowLink";
export { MainAction, MainLink } from "./controls/MainAction";
export { Yours } from "./display/Yours";
export { RegionBadge } from "./display/RegionBadge";
export { Logo } from "./display/Logo";
export { BirthdayBanner } from "./display/BirthdayBanner";
export { Cake } from "./display/Cake";
export { BirthdayClock } from "./display/birthday";
export { BackKey } from "./controls/BackKey";
export { leaveTrail, stepsToOpener } from "./util/trail";
export { Menu, type MenuItem } from "./controls/Menu";
export { PickerKey } from "./controls/PickerKey";
export { Modal } from "./controls/Modal";
export { wrapFocus } from "./util/useDialog";
export { plainOptions, Select } from "./controls/Select";
export { ProviderLogo, ProviderMark } from "./display/ProviderMark";
export {
  bestOfWords,
  count,
  gameNo,
  hitPts,
  MINUS,
  NONE,
  oneDecimal,
  ordinal,
  ptsWord,
  outcome,
  pct,
  perGame,
  perGameValue,
  placeOf,
  plural,
  pointsOf,
  pointsOrNone,
  orNone,
  result,
  score,
  seriesResult,
  wonBy,
  seriesTitle,
  signed,
  type Score,
} from "./text/figures";
export { money, mToWon, wonToM, formatWon, formatWonShort, WON_PER_M } from "./text/money";
export { browserZone, dayInRow, knownZones, countdownFigures, countdownFiguresIn, countdownOf, countdownText, momentIn, timeIn, type Countdown } from "./text/time";
export { RegionDeadlinesProvider, timeLeft, type RegionDeadlines } from "./util/regionDeadlines";
export { deadlineAt, untilChange, useDeadline, type DeadlineAt } from "./util/deadline";
export { MoveMark, PriceMove, RankMove } from "./display/Move";
export { RowPlayer } from "./display/RowPlayer";
export { browserStorage, rememberedView, rememberView, streamKeyOf, VIEW_KEYS } from "./util/rememberedView";
export { OutlinedKey } from "./controls/OutlinedKey";
export { QuietKey, QuietMark } from "./controls/QuietKey";
export { Backdrop } from "./frame/Backdrop";
export { FootBar } from "./frame/FootBar";
export { SaveBar } from "./frame/SaveBar";
export { SideOver } from "./frame/SideOver";
export { DeadlineDue } from "./frame/DeadlineDue";
export { WeekStatus } from "./display/WeekStatus";
export { DeadlineHead } from "./frame/DeadlineHead";
export { PageFoot, PageFrame } from "./frame/PageFrame";
export { PageHead, type WeekNav } from "./frame/PageHead";
export { RuledHead } from "./frame/RuledHead";
export { FoldArrow, FoldPanel, ShutPanel } from "./frame/FoldPanel";
export { Panel } from "./frame/Panel";
export { Strip } from "./frame/Strip";
export { inertOutside, returnTo, type InertNode } from "./frame/pageFocus";
export { Placeholder } from "./frame/Placeholder";
export { PlayerPhoto } from "./display/PlayerPhoto";
export { chooseOnKey, selectable } from "./util/selectable";
export { usePhone, useSnug, useWrapped } from "./util/usePhone";
export { useOnline, watchServer } from "./util/online";
export { sum } from "../../shared/sum";
export { weekInPath, weekStarts, weekSteps } from "./util/weeks";
export { SectionHead } from "./frame/SectionHead";
export { PointsTile } from "./display/PointsTile";
export { ResultSquare, SeriesOutcome, SeriesSquare } from "./display/ResultSquare";
export { SeriesResult, type SeriesRow, type SeriesState } from "./display/SeriesResult";
export { CardFixtures } from "./card/CardFixtures";
export { CardHistory } from "./card/CardHistory";
export { CardGames, CardWeek, CardWeekSeries } from "./card/CardWeek";
export { FullCard } from "./card/FullCard";
export type { CardFacts, CardFixture, CardSeasons, CardSeries, SeasonLine } from "./card/types";
export { SeriesStrip, type StripNext, type StripPast } from "./display/SeriesStrip";
export { SideSection } from "./frame/SideSection";
export { Empty, ErrorState, Loading } from "./display/States";
export { NoSuchPage } from "./frame/NoSuchPage";
export { Table, type Column } from "./display/Table";
export { SheetKeys } from "./controls/SheetKeys";
export { TabPanel, Tabs } from "./controls/Tabs";
export { FinalTag, LiveMark, LiveTag, NotFinalTag, Tag } from "./display/Tag";
export { TierTag, type SplitStanding, type Standing } from "./display/TierTag";
export { TierCrest, tierInk } from "./display/TierCrest";
export { Toast, useToast } from "./controls/Toast";
export { Time } from "./display/Time";
export { TopBar } from "./frame/TopBar";
export { ViewToggle } from "./controls/ViewToggle";
export { WeekArrow, WeekStep } from "./controls/WeekArrow";
export {
  against,
  askBuff,
  BACK,
  ALREADY_UNLIMITED,
  BUFF_KEYS,
  buffOn,
  squadBack,
  captainHint, captainSum,
  CARD_EMPTY_TAB,
  COACH_LINES,
  COACH_SERIES_LINES,
  PLAYER_LINES,
  CARD_WORDS,
  CHEER_LABEL,
  CHEER_KINDS,
  CHEER_WORD,
  CHEERS_RECEIVED,
  type CheerKind,
  CLOSE,
  COPY,
  BREAK_WORDS,
  DEADLINE,
  DIVISION_NUMERAL,
  emptySaid,
  DOT,
  benchPlays,
  flexAs,
  EO,
  eoOf,
  faceOff,
  HEADS,
  LEAGUE_NAME,
  LOG_IN,
  HINTS,
  PAGE_FAILED,
  playBuff,
  NOT_STARTING,
  RIOT_NOTICE,
  SAVED_NEWS,
  GOLD_LEAD_SHORT,
  SCORING_LINE,
  SEASON_OVER,
  splitOver,
  TAG_WORD,
  teamFull,
  FIGHTING,
  tierName,
  VERSUS,
  weekLine,
  weekName,
  weekBeside,
  weekLines,
  weekNo,
  weekOfSeason,
  type SeasonSplits,
  lineupTitle, weekSeries,
  YOUR_TIME,
  RULES,
} from "./words";
// The new look's shared display parts (docs/design/approved/home/; issue 865).
export { BenchRow } from "./display/BenchRow";
export { CaptainMark, CaptainState } from "./display/CaptainMark";
export { CheerMark } from "./display/CheerMark";
export { FigureRow } from "./display/FigureRow";
export { ListRow } from "./display/ListRow";
export { NewsStrip, type PlayerNews } from "./display/NewsStrip";
export { Difficulty, Opponents, RatedWeek, type OpponentSeries } from "./display/Opponents";
export { OverallLine } from "./display/OverallLine";
export { PlayerName } from "./display/PlayerName";
export { SeriesMirror, type MirrorSeries, type MirrorStarter } from "./display/SeriesMirror";
export { SHIRT_CUT, ShirtTile, takesDarkLine } from "./display/ShirtTile";
export { BenchStrip, SlotRow } from "./display/SlotRow";
export { RowArrow } from "./display/RowArrow";
export { StarterSlot, type SlotSeries, type SlotState } from "./display/StarterSlot";
export { EmptySlot } from "./display/EmptySlot";
export { AutoSubMark, SwapIcon, SwapMark } from "./display/SwapMark";
export { CardFigureRow, CardHeadline, ShortCard, type ShortCardRow, type ShortCardSeries } from "./display/ShortCard";
export { FootPlayer } from "./display/FootPlayer";
export { WarningBar } from "./display/WarningBar";
export { WarningTriangle } from "./display/WarningTriangle";
export { CAPTAIN_MARK, ROW_ARROW, seriesSaid, starterSaid } from "./words";

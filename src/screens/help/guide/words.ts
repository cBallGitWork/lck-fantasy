// Help's guide, every word of it: the intro, the pages the Help menu steps through, and the
// glossary (spec/12, Help).
import { SCREEN_NAME } from "../../../paths";
import { BUFFS, CAPTAIN_MULTIPLIER, captained, HIT_POINTS, TEAM_CAP } from "../../../fixtures/week3";
import { plural, TAG_WORD } from "../../../parts";
import { REGION, SEASON_DATA, SPLIT_COUNT } from "../../../../shared/region";
import { SQUAD_SIZE } from "../../../rift";
import { BANK_CAP, BENCH, BUDGET, CAPTAIN_PICK, FREE_PER_WEEK, OVERALL_CUT, PLAYERS, RAISED, STARTERS } from "../facts";
import { BUFF_PLAY, CAPTAIN_EXAMPLE, CAPTAIN_TIMES, DEADLINE_RULE, orList, type Item } from "../words";

export const INTRO = {
  big: `Flol is a free fantasy game where you pick real ${REGION.name} players, from ${SEASON_DATA.competition.region}'s League of Legends league, and score points from how they play in their actual games.`,
  rest: "You start by building a squad, choosing your starters, picking a Captain each week, and then managing your team across the whole season. You play against everyone else on Flol, and you can make leagues to take on your friends.",
};

/** The made-up week a hit is shown on. */
const HIT_EXAMPLE_WEEK = 48;

/** The guide, one page at a time, in the Help menu's order. */
export const GUIDE: readonly Item[] = [
  {
    id: "in-60",
    title: "Flol in 60 seconds",
    blocks: [
      {
        facts: [
          ["Squad", `${SQUAD_SIZE}`, `${PLAYERS} real ${REGION.name} players and a coach`],
          ["Starters", `${STARTERS}`, `one in each role, a Flex, and a whole ${REGION.name} team as your coach`, "slots"],
          ["Bench", `${BENCH}`, "come on if a starter doesn't play"],
          ["Budget", BUDGET, "game money, not real money"],
          ["Captain", `×${CAPTAIN_MULTIPLIER}`, `his points count ${CAPTAIN_TIMES}`, "captain"],
          ["Buffs", `${BUFFS.length}`, "one-offs you play, one a week at most"],
        ],
      },
      { p: "Your players score for what they do in real games, such as kills, assists and staying alive. Transfers let you swap players as the season goes on. The aim is the most points over the season: climb the rankings and beat your friends in leagues." },
    ],
  },
  {
    id: "weeks",
    title: "How a week works",
    blocks: [
      { p: `A Flol week is one ${REGION.name} week. Week 1, Week 2 and so on.` },
      {
        facts: [
          ["Series", "Most teams play one or two. A series is two teams playing best of 3 or best of 5 games. Home shows each one in your own time."],
          ["Deadline", `${DEADLINE_RULE} Save your changes by then. Home shows it in your own time.`],
          ["Points", `Go up live during the games, and are final about 3 hours after each series ends, or once the final stats are in, which can be the next day. Until then they read ${TAG_WORD.notFinal}.`],
        ],
      },
      { p: "Some weeks a team plays no series, and not only in the playoffs. In the playoffs a team might also play several." },
    ],
  },
  {
    id: "build-squad",
    step: 1,
    title: "Build your squad",
    blocks: [
      { p: `Pick ${PLAYERS} players and a coach on ${SCREEN_NAME.createTeam}, spending no more than ${BUDGET}. You need at least one player in each of the five roles, and no more than ${TEAM_CAP} from one ${REGION.name} team. You'll be asked to sign up when you save.` },
      { p: "A good first squad usually has:" },
      {
        list: [
          "Players who start every series for their team.",
          "Good players in every role, not just Mids and Bots. Tops and Supports need fewer kills to score, so they can keep up.",
          "A team in your coach slot that wins a lot, since winning a series scores well.",
          `Cheaper players on your bench, so more of your money goes on the ${STARTERS} who score.`,
          "One or two players who score well week after week, to captain.",
        ],
      },
    ],
  },
  {
    id: "pick-starters",
    step: 2,
    title: "Pick your starters",
    blocks: [
      { p: `Each week you choose ${STARTERS} starters from your ${SQUAD_SIZE} on Pick Team. To swap two players, tap one, then tap one of the players that lights up. Press Save team when you're done; nothing changes until you do.` },
      { p: `Your ${BENCH} bench players sit in an order you choose. If a starter plays no games that week, your first bench player comes on for him if he fits, then your second.` },
      { p: "When picking your starters, ask:" },
      { list: ["Who is sure to start for his team?", "Whose team has an easy week, or two series instead of one?", "Is your bench in the right order?"] },
    ],
  },
  {
    id: "choose-captain",
    step: 3,
    title: "Choose your Captain",
    blocks: [
      { p: `Your Captain is your biggest call each week, because his points count ${CAPTAIN_TIMES}. Tap a starter on Pick Team, press Make Captain, then save.` },
      { p: "Pick someone who is very likely to play and who usually scores well. There's no vice-captain, so if your Captain plays no games that week, nobody gets the extra points." },
      { ex: `Say you captain ${CAPTAIN_PICK.name} and he scores ${CAPTAIN_EXAMPLE}. He gives you ${captained(CAPTAIN_EXAMPLE)}: ${CAPTAIN_EXAMPLE} × ${CAPTAIN_MULTIPLIER} is ${CAPTAIN_EXAMPLE * CAPTAIN_MULTIPLIER}, and anything after the point is dropped.` },
    ],
  },
  {
    id: "points-scored",
    step: 4,
    title: "Understand how points are scored",
    blocks: [
      { p: "Players score in every game of a series, and their best games count. The main ways to score are:" },
      { list: ["Kills and assists", "Not dying, or dying little", "Having more gold than the player opposite early in the game", "Solo kills, first blood, multikills and stealing monsters"] },
      { p: "Your coach slot scores for what the whole team does: the first tower, killing more dragons and barons than the other team, quick wins, and winning the series. A team can lose points for losing a series." },
      { link: "fullScoring" },
    ],
  },
  {
    id: "make-transfers",
    step: 5,
    title: "Make transfers to improve your squad",
    blocks: [
      { p: "Transfers let you change your squad during the season, on Transfers. Use them to:" },
      { list: ["Replace a player who has lost his place to a stand-in.", "Bring in players who are scoring well, or whose teams have an easy week.", "Move money between roles."] },
      { p: `You get ${plural(FREE_PER_WEEK, "free transfer")} a week. Each extra one takes ${HIT_POINTS} points off that week's score, often called a hit. If you don't use your free transfer, it carries over, and you can save up to ${BANK_CAP}.` },
      { ex: `Say you have ${plural(FREE_PER_WEEK, "free transfer")} and make ${FREE_PER_WEEK + 1}. The extra one costs ${HIT_POINTS}, so a week of ${HIT_EXAMPLE_WEEK} points counts as ${HIT_EXAMPLE_WEEK - HIT_POINTS}.` },
    ],
  },
  {
    id: "using-buffs",
    step: 6,
    title: "Use buffs at the right time",
    blocks: [
      { p: "Buffs are for big weeks. You get each one once a split, and can play only one in any week." },
      { table: "buffs" },
      { list: BUFFS.map((buff) => BUFF_PLAY[buff]) },
    ],
  },
  {
    id: "join-leagues",
    step: 7,
    title: "Join leagues and take on your friends",
    blocks: [
      { p: `You're put in three leagues when you join: Overall, your country, and fans of your favourite ${REGION.name} team.` },
      { p: "To play your friends, go to Leagues and press Create a league, then send them its code or link. If a friend sends you a code, press Join a league on Leagues and enter it." },
    ],
  },
  {
    id: "weekly-checklist",
    title: "Your weekly checklist",
    blocks: [
      { p: "Before each deadline, check:" },
      {
        check: true,
        list: [
          `Have you picked your ${STARTERS} starters?`,
          "Have you picked your Captain?",
          "Is your bench in the right order?",
          "Is any of your players not starting, or is his team not playing?",
          "Do you need a transfer?",
          "Do you want to play a buff?",
        ],
      },
    ],
  },
  { id: "glossary", title: "Flol glossary", blocks: [{ table: "glossary" }] },
];

/** The glossary, in groups. */
export const GLOSSARY: readonly { group: string; terms: readonly (readonly [string, string])[] }[] = [
  {
    group: "The week",
    terms: [
      ["Week", `One ${REGION.name} week. Most teams play one or two series in it, some none, and your players score for what they do in them.`],
      ["Deadline", `${DEADLINE_RULE} Make your changes before it.`],
      ["Series", `Two ${REGION.name} teams playing best of 3 or best of 5 games.`],
      ["Split", `One of the ${REGION.name} season's ${SPLIT_COUNT} parts. Buffs reset each split.`],
      ["Playoffs", `The knockout end of a split, with a bigger budget and up to ${RAISED.teamCap} players from one team.`],
    ],
  },
  {
    group: "Your squad",
    terms: [
      ["Squad", `Your ${PLAYERS} players and a coach.`],
      ["Starters", `The ${STARTERS} who score for you this week.`],
      ["Bench", `Your other ${BENCH}, who come on if a starter doesn't play.`],
      ["Roles", "Top, Jungle, Mid, Bot and Support: the five places in a League of Legends team."],
      ["Flex", "A starter in any role."],
      ["Coach", `Your starter that is a whole ${REGION.name} team, shown by its head coach.`],
      ["Captain", `The player whose points count ${CAPTAIN_TIMES}.`],
      ["Transfer", "Selling one player and buying another."],
      ["Free transfer", "A transfer that costs no points."],
      ["Hit", `The ${HIT_POINTS} points taken off for each extra transfer.`],
      ["Buff", `A one-off you play in a week: ${orList(BUFFS)}.`],
    ],
  },
  {
    group: "In a game",
    terms: [
      ["Kill, assist, death", "Killing an enemy, helping a teammate kill one, and being killed."],
      ["Solo kill", "A kill with no help from a teammate."],
      ["First blood", "The first kill of a game."],
      ["Multikill", "A quadra (four kills close together) or a penta (five)."],
      ["Gold lead at 15, GD15", "Having more gold early in the game than the player in the same role on the other team."],
      ["Tower", "A defensive building. A team destroys towers on the way to winning."],
      ["Dragon, baron, elder dragon", "Big monsters the two teams fight over for boosts."],
      ["Steal", "Killing a monster the other team was fighting."],
      ["Stand-in", "A player who plays in place of a team's usual starter."],
    ],
  },
  {
    group: "Prices and leagues",
    terms: [
      ["Price change", "When a player's price goes up or down, once a week at the deadline."],
      ["Overall", "The league with everyone in it."],
      ...(OVERALL_CUT ? [["Legend and Rise", `The top and bottom halves of Overall in ${OVERALL_CUT.into}.`] as const] : []),
      ["Tier", "Your place in Overall, shown as a League of Legends tier from Iron to Challenger."],
    ],
  },
];

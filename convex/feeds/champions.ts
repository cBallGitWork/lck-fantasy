// Riot's live feed names a champion by its game id ("XinZhao", "MonkeyKing"); the settled stats
// (Oracle's Elixir) by the name players know ("Xin Zhao", "Wukong"). This is the one home that
// turns the first into the second, so a champion reads the same live and once final (#1218).

/** Each champion whose feed id isn't its name: the id, then the name the settled stats use. */
const NAMED_APART: Record<string, string> = {
  AurelionSol: "Aurelion Sol",
  Belveth: "Bel'Veth",
  Chogath: "Cho'Gath",
  DrMundo: "Dr. Mundo",
  JarvanIV: "Jarvan IV",
  KSante: "K'Sante",
  Kaisa: "Kai'Sa",
  Khazix: "Kha'Zix",
  KogMaw: "Kog'Maw",
  Leblanc: "LeBlanc",
  LeeSin: "Lee Sin",
  MasterYi: "Master Yi",
  MissFortune: "Miss Fortune",
  MonkeyKing: "Wukong",
  Nunu: "Nunu & Willump",
  RekSai: "Rek'Sai",
  Renata: "Renata Glasc",
  TahmKench: "Tahm Kench",
  TwistedFate: "Twisted Fate",
  Velkoz: "Vel'Koz",
  XinZhao: "Xin Zhao",
};

/** Every other champion, whose feed id is its name. */
const NAMED_ALIKE = [
  "Aatrox", "Ahri", "Akali", "Akshan", "Alistar", "Ambessa", "Amumu", "Anivia", "Annie", "Aphelios", "Ashe", "Aurora", "Azir",
  "Bard", "Blitzcrank", "Brand", "Braum", "Briar", "Caitlyn", "Camille", "Cassiopeia", "Corki", "Darius", "Diana", "Draven",
  "Ekko", "Elise", "Evelynn", "Ezreal", "Fiddlesticks", "Fiora", "Fizz", "Galio", "Gangplank", "Garen", "Gnar", "Gragas",
  "Graves", "Gwen", "Hecarim", "Heimerdinger", "Hwei", "Illaoi", "Irelia", "Ivern", "Janna", "Jax", "Jayce", "Jhin", "Jinx",
  "Kalista", "Karma", "Karthus", "Kassadin", "Katarina", "Kayle", "Kayn", "Kennen", "Kindred", "Kled", "Leona", "Lillia",
  "Lissandra", "Locke", "Lucian", "Lulu", "Lux", "Malphite", "Malzahar", "Maokai", "Mel", "Milio", "Mordekaiser", "Morgana", "Naafiri",
  "Nami", "Nasus", "Nautilus", "Neeko", "Nidalee", "Nilah", "Nocturne", "Olaf", "Orianna", "Ornn", "Pantheon", "Poppy", "Pyke",
  "Qiyana", "Quinn", "Rakan", "Rammus", "Rell", "Renekton", "Rengar", "Riven", "Rumble", "Ryze", "Samira", "Sejuani", "Senna",
  "Seraphine", "Sett", "Shaco", "Shen", "Shyvana", "Singed", "Sion", "Sivir", "Skarner", "Smolder", "Sona", "Soraka", "Swain",
  "Sylas", "Syndra", "Taliyah", "Talon", "Taric", "Teemo", "Thresh", "Tristana", "Trundle", "Tryndamere", "Twitch", "Udyr",
  "Urgot", "Varus", "Vayne", "Veigar", "Vex", "Vi", "Viego", "Viktor", "Vladimir", "Volibear", "Warwick", "Xayah", "Xerath",
  "Yasuo", "Yone", "Yorick", "Yunara", "Yuumi", "Zaahen", "Zac", "Zed", "Zeri", "Ziggs", "Zilean", "Zoe", "Zyra",
];

/** Every feed id the map knows. */
export const FEED_CHAMPION_IDS: readonly string[] = [...Object.keys(NAMED_APART), ...NAMED_ALIKE];
const SETTLED_NAMES = new Set([...Object.values(NAMED_APART), ...NAMED_ALIKE]);

/** The name the settled stats give the feed's `championId`. A settled name passes untouched (the sim
 *  feeds those, convex/feeds/replay.ts). An id we don't know shows as it came, and is logged so the
 *  map can learn it. */
export function championName(championId: string): string {
  const named = NAMED_APART[championId];
  if (named !== undefined) return named;
  if (!SETTLED_NAMES.has(championId)) console.error(`Live feed champion "${championId}" isn't one we know, so it shows as the feed spells it.`);
  return championId;
}

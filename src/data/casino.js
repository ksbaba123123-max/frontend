export const PROVIDERS = [
  "ALL",
  "LIVE",
  "FUN GAMES",
  "VIRTUALS",
  "PREDICTION",
  "TURBO",
  "STUDIO",
];

export const CHIPS = [
  "Others",
  "Lightning",
  "Dragon Tiger",
  "Teenpatti",
  "Baccarat",
  "Sicbo",
  "Lucky7",
  "Roulette",
  "Poker",
  "Andar Bahar",
  "32 Cards",
  "Lottery",
  "Hi Lo",
  "Game Show",
];

export const GAMES = [
  game("lobby", "Fantasy Lobby", "Pick a contest", "FUN GAMES", "Others", "#1a3a8a", "#0b1b4a"),
  game("aaa", "Amar Akbar Anthony", "Three way card", "LIVE", "Teenpatti", "#6a1230", "#1a0a18"),
  game("judge", "3 Card Judgement", "High card wins", "LIVE", "Teenpatti", "#12306a", "#070c22"),
  game("queen", "Queen Race", "Card race", "VIRTUALS", "Others", "#3a1280", "#120828"),
  game("race20", "Race 20", "Twenty card race", "VIRTUALS", "Others", "#0c4a88", "#061428"),
  game("war", "Casino War", "Higher card", "LIVE", "Others", "#1a3a78", "#0a1428"),
  game("worli", "Worli Matka", "Matka numbers", "PREDICTION", "Lottery", "#8a5a10", "#2a1804"),
  game("trio", "Trio", "Three dice", "LIVE", "Sicbo", "#123a78", "#081428"),
  game("bolly", "Bollywood Casino", "Star cards", "LIVE", "Teenpatti", "#6a1848", "#180814"),
  game("dus", "Dus Ka Dum", "Closer to ten", "LIVE", "Lucky7", "#123a6a", "#08101c"),
  game("card20", "One Card 20", "Single card", "LIVE", "Others", "#1a3a70", "#0a1424"),
  game("oneday", "One Card One Day", "Day card", "LIVE", "Others", "#5a1848", "#180814"),
  game("race17", "Race 17", "Seventeen race", "VIRTUALS", "Others", "#0c3a78", "#061018"),
  game("note", "Note Number", "Lucky note", "PREDICTION", "Lottery", "#6a1840", "#180810"),
  game("center", "Center Card", "Middle card", "LIVE", "Teenpatti", "#3a1868", "#100818"),
  game("high", "High Card", "Highest wins", "LIVE", "Others", "#12306a", "#080c20"),
  game("studio", "Studio Dice", "Three dice", "STUDIO", "Sicbo", "#0c4a40", "#061810"),
  game("dragon", "Dragon Tiger", "Fast card duel", "LIVE", "Dragon Tiger", "#8a1818", "#1a0808"),
  game("teen", "Teen Patti", "Three card show", "LIVE", "Teenpatti", "#0c5a38", "#061810"),
  game("andar", "Andar Bahar", "Side cards", "LIVE", "Andar Bahar", "#6a3010", "#1a1008"),
  game("roulette", "Roulette", "European wheel", "LIVE", "Roulette", "#1a5a28", "#081408"),
  game("lucky", "Lucky 7", "Over or under", "LIVE", "Lucky7", "#1a4a78", "#081018"),
  game("poker", "Poker", "Hold'em table", "LIVE", "Poker", "#123a28", "#081410"),
  game("baccarat", "Baccarat", "Player or banker", "LIVE", "Baccarat", "#3a1848", "#140810"),
  game("cards32", "32 Cards", "High total", "LIVE", "32 Cards", "#1a3060", "#080c18"),
  game("hilo", "Hi Lo", "Next card", "TURBO", "Hi Lo", "#4a2860", "#140818"),
  game("sicbo", "Sic Bo", "Dice total", "LIVE", "Sicbo", "#0c4060", "#061418"),
  game("lightning", "Lightning Roulette", "Boosted wheel", "TURBO", "Lightning", "#3a2080", "#100818"),
  game("show", "Live Game Show", "Hosted table", "STUDIO", "Game Show", "#6a1848", "#180810"),
  game("aviator", "Aviator", "Crash round", "TURBO", "Others", "#0c3a68", "#061018"),
];

function game(id, name, line, group, chip, a, b) {
  return { id, name, line, group, chip, a, b };
}

import { MAX_GUESSES } from './game.js';

const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

// Reads saved stats, falling back to zeros for anything missing or damaged.
export function parseStats(json) {
  let saved;
  try {
    saved = JSON.parse(json);
  } catch {}
  return {
    streak: count(saved?.streak),
    bestStreak: count(saved?.bestStreak),
    losses: count(saved?.losses),
    // wins[0] is games won in one try, wins[1] in two, and so on
    wins: Array.from({ length: MAX_GUESSES }, (_, i) => count(saved?.wins?.[i])),
  };
}

export function recordGame(stats, won, guessCount) {
  const streak = won ? stats.streak + 1 : 0;
  return {
    streak,
    bestStreak: Math.max(stats.bestStreak, streak),
    losses: stats.losses + (won ? 0 : 1),
    wins: stats.wins.map((n, i) => (won && i === guessCount - 1 ? n + 1 : n)),
  };
}

export function summarize(stats) {
  const won = stats.wins.reduce((a, b) => a + b, 0);
  const played = won + stats.losses;
  return { played, winRate: played ? Math.round((won / played) * 100) : 0 };
}

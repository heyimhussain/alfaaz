// Placeholder word list. Every word must be exactly five letters (see splitWord).
export const ANSWERS = ['الفاظ'];

// TODO: once there is a dictionary, reject guesses that aren't in it.
// Until then any five letters count as a guess.
export function isAllowedGuess(word) {
  return true;
}

export function pickAnswer() {
  return ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
}

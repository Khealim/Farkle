export type Hand = 'right' | 'left';

const KEY = 'farkle.hand';

export function loadHand(): Hand {
  try {
    return localStorage.getItem(KEY) === 'left' ? 'left' : 'right';
  } catch {
    return 'right';
  }
}

export function saveHand(hand: Hand): void {
  try {
    localStorage.setItem(KEY, hand);
  } catch {
    // preference simply won't persist
  }
}

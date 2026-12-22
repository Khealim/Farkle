export type Hand = 'right' | 'left';
export type Layout = 'auto' | 'portrait' | 'landscape';
export type Theme = 'regular' | 'medieval';

export interface Settings {
  hand: Hand;
  layout: Layout;
  theme: Theme;
  /** Fun mode: Szotyi's Blessing + special dice. Off by default. */
  fun: boolean;
}

const KEY = 'farkle.settings.v1';
const LEGACY_HAND_KEY = 'farkle.hand';

export const DEFAULT_SETTINGS: Settings = {
  hand: 'right',
  layout: 'auto',
  theme: 'medieval',
  fun: false,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    const legacyHand = localStorage.getItem(LEGACY_HAND_KEY) === 'left' ? 'left' : undefined;
    return {
      hand: parsed.hand === 'left' || parsed.hand === 'right' ? parsed.hand : (legacyHand ?? 'right'),
      layout:
        parsed.layout === 'portrait' || parsed.layout === 'landscape' ? parsed.layout : 'auto',
      theme: parsed.theme === 'regular' ? 'regular' : 'medieval',
      fun: parsed.fun === true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // preferences simply won't persist
  }
}

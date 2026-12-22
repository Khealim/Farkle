export type Layout = 'auto' | 'portrait' | 'landscape';
export type Theme = 'regular' | 'medieval';

export interface Settings {
  layout: Layout;
  theme: Theme;
  /** Fun mode: Szotyi's Blessing + special dice. Off by default. */
  fun: boolean;
}

const KEY = 'farkle.settings.v1';

export const DEFAULT_SETTINGS: Settings = {
  layout: 'auto',
  theme: 'medieval',
  fun: false,
};

/** Unknown or retired keys (such as the old left/right `hand`) are simply ignored. */
export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
    return {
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

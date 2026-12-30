import { Difficulty } from "./ai";

export type GameMode = "pvp" | "pvc";

export interface Settings {
  mode: GameMode;
  difficulty: Difficulty;
  soundOn: boolean;
}

const STORAGE_KEY = "bead:settings";

const DEFAULT_SETTINGS: Settings = {
  mode: "pvc",
  difficulty: "medium",
  soundOn: true,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage failures (e.g. private browsing) — settings just won't persist.
  }
}

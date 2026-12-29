export type WatchProgress = {
  titleId: string;
  episodeId?: string;
  position: number;
  duration: number;
  updatedAt: number;
};

const PROGRESS_KEY = "irlgamers.stream.progress";
const FAVORITES_KEY = "irlgamers.stream.favorites";
const CHANGE_EVENT = "irlgamers.stream.change";

function emitChange(): void {
  if (!canUseStorage()) {
    return;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeStreamStorage(onStoreChange: () => void): () => void {
  if (!canUseStorage()) {
    return () => undefined;
  }
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

export function getProgressSnapshot(): string {
  if (!canUseStorage()) {
    return "[]";
  }
  return window.localStorage.getItem(PROGRESS_KEY) ?? "[]";
}

export function getFavoritesSnapshot(): string {
  if (!canUseStorage()) {
    return "[]";
  }
  return window.localStorage.getItem(FAVORITES_KEY) ?? "[]";
}

export function getServerSnapshot(): string {
  return "[]";
}

function canUseStorage(): boolean {
  return typeof window !== "undefined";
}

export function readProgress(): WatchProgress[] {
  if (!canUseStorage()) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as WatchProgress[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeProgress(entries: WatchProgress[]): void {
  if (!canUseStorage()) {
    return;
  }
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(entries));
  emitChange();
}

export function saveProgress(entry: WatchProgress): WatchProgress[] {
  const next = [
    entry,
    ...readProgress().filter((item) => item.titleId !== entry.titleId),
  ].slice(0, 20);
  writeProgress(next);
  return next;
}

export function clearProgress(titleId: string): WatchProgress[] {
  const next = readProgress().filter((item) => item.titleId !== titleId);
  writeProgress(next);
  return next;
}

export function getProgressForTitle(titleId: string): WatchProgress | undefined {
  return readProgress().find((item) => item.titleId === titleId);
}

export function readFavorites(): string[] {
  if (!canUseStorage()) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeFavorites(ids: string[]): void {
  if (!canUseStorage()) {
    return;
  }
  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  emitChange();
}

export function toggleFavorite(titleId: string): string[] {
  const current = readFavorites();
  const next = current.includes(titleId)
    ? current.filter((id) => id !== titleId)
    : [titleId, ...current];
  writeFavorites(next);
  return next;
}

export function progressRatio(entry: WatchProgress): number {
  if (!entry.duration) {
    return 0;
  }
  return Math.min(1, Math.max(0, entry.position / entry.duration));
}

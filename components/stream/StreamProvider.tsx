"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  getFavoritesSnapshot,
  getProgressSnapshot,
  getServerSnapshot,
  saveProgress,
  subscribeStreamStorage,
  toggleFavorite,
  type WatchProgress,
} from "@/lib/stream/storage";

type StreamContextValue = {
  ready: boolean;
  favorites: string[];
  progress: WatchProgress[];
  isFavorite: (titleId: string) => boolean;
  toggleFavorite: (titleId: string) => void;
  rememberProgress: (entry: WatchProgress) => void;
};

const StreamContext = createContext<StreamContextValue | null>(null);

function parseFavorites(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseProgress(raw: string): WatchProgress[] {
  try {
    const parsed = JSON.parse(raw) as WatchProgress[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function StreamProvider({ children }: { children: React.ReactNode }) {
  const favoritesRaw = useSyncExternalStore(
    subscribeStreamStorage,
    getFavoritesSnapshot,
    getServerSnapshot,
  );
  const progressRaw = useSyncExternalStore(
    subscribeStreamStorage,
    getProgressSnapshot,
    getServerSnapshot,
  );
  const favorites = useMemo(() => parseFavorites(favoritesRaw), [favoritesRaw]);
  const progress = useMemo(() => parseProgress(progressRaw), [progressRaw]);

  const isFavorite = useCallback(
    (titleId: string) => favorites.includes(titleId),
    [favorites],
  );

  const onToggleFavorite = useCallback((titleId: string) => {
    toggleFavorite(titleId);
  }, []);

  const rememberProgress = useCallback((entry: WatchProgress) => {
    saveProgress(entry);
  }, []);

  const value = useMemo(
    () => ({
      ready: true,
      favorites,
      progress,
      isFavorite,
      toggleFavorite: onToggleFavorite,
      rememberProgress,
    }),
    [favorites, progress, isFavorite, onToggleFavorite, rememberProgress],
  );

  return <StreamContext.Provider value={value}>{children}</StreamContext.Provider>;
}

export function useStreamState(): StreamContextValue {
  const value = useContext(StreamContext);
  if (!value) {
    throw new Error("useStreamState måste användas inom StreamProvider");
  }
  return value;
}

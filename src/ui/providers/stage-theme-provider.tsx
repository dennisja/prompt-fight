"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import {
  DEFAULT_STAGE_THEME,
  isStageThemeId,
  STAGE_THEME_LIST,
  STAGE_THEMES,
  type StageThemeId,
  type StageThemeMetadata,
} from "@/ui/tokens/stage-themes";

const TEXT = {
  missingProviderError:
    "useStageTheme must be used within a StageThemeProvider.",
} as const;

const WRAPPER_BASE_CLASSES =
  "min-h-full bg-[var(--pf-canvas)] text-[var(--pf-ink)] transition-colors duration-200 motion-reduce:transition-none";

export type StageThemeContextValue = {
  theme: StageThemeId;
  themeMeta: StageThemeMetadata;
  themes: readonly StageThemeMetadata[];
  setTheme: (nextTheme: StageThemeId) => void;
};

type ManualOverrideState = {
  scopeKey: string;
  theme: StageThemeId;
};

const StageThemeContext = createContext<StageThemeContextValue | null>(null);

const storageListeners = new Set<() => void>();

function subscribeToStorage(listener: () => void): () => void {
  storageListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      storageListeners.delete(listener);
    };
  }

  window.addEventListener("storage", listener);
  return () => {
    storageListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getServerThemeSnapshot(): StageThemeId | null {
  return null;
}

function readPersistedTheme(
  persistKey: string | undefined
): StageThemeId | null {
  if (!persistKey || typeof window === "undefined") {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(persistKey);
    return isStageThemeId(rawValue) ? rawValue : null;
  } catch {
    return null;
  }
}

function writePersistedTheme(
  persistKey: string,
  nextTheme: StageThemeId
): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    window.localStorage.setItem(persistKey, nextTheme);
    for (const listener of storageListeners) {
      listener();
    }
    return true;
  } catch {
    return false;
  }
}

export type StageThemeProviderProps = {
  children: React.ReactNode;
  initialTheme?: StageThemeId;
  persistKey?: string;
  className?: string;
};

/**
 * Scopes `[data-stage-theme]` CSS tokens around a subtree and optionally
 * syncs user theme selection to `localStorage` after hydration.
 */
export default function StageThemeProvider({
  children,
  initialTheme = DEFAULT_STAGE_THEME,
  persistKey,
  className,
}: StageThemeProviderProps) {
  const scopeKey = `${persistKey ?? ""}:${initialTheme}`;
  const [manualOverride, setManualOverride] =
    useState<ManualOverrideState | null>(null);

  const getClientSnapshot = useCallback(
    () => readPersistedTheme(persistKey),
    [persistKey]
  );

  // Returning null from the server snapshot ensures initial hydration matches
  // `initialTheme` before applying any client-saved localStorage override.
  const persistedTheme = useSyncExternalStore(
    subscribeToStorage,
    getClientSnapshot,
    getServerThemeSnapshot
  );

  const activeOverride =
    manualOverride?.scopeKey === scopeKey ? manualOverride.theme : null;
  const theme = activeOverride ?? persistedTheme ?? initialTheme;

  const setTheme = useCallback(
    (nextTheme: StageThemeId) => {
      if (!isStageThemeId(nextTheme)) {
        return;
      }

      if (persistKey && writePersistedTheme(persistKey, nextTheme)) {
        setManualOverride(null);
        return;
      }

      setManualOverride({ scopeKey, theme: nextTheme });
    },
    [persistKey, scopeKey]
  );

  const contextValue = useMemo<StageThemeContextValue>(
    () => ({
      theme,
      themeMeta: STAGE_THEMES[theme],
      themes: STAGE_THEME_LIST,
      setTheme,
    }),
    [theme, setTheme]
  );

  const wrapperClassName = className
    ? `${WRAPPER_BASE_CLASSES} ${className}`
    : WRAPPER_BASE_CLASSES;

  return (
    <StageThemeContext.Provider value={contextValue}>
      <div data-stage-theme={theme} className={wrapperClassName}>
        {children}
      </div>
    </StageThemeContext.Provider>
  );
}

export function useStageTheme(): StageThemeContextValue {
  const context = useContext(StageThemeContext);

  if (!context) {
    throw new Error(TEXT.missingProviderError);
  }

  return context;
}

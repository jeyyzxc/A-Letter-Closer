import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "alc-theme";
const THEME_META = {
  light: "#fcf6ee",
  dark: "#161014",
};

const listeners = new Set();
let transitionTimer = 0;

function normalizeTheme(value) {
  return value === "dark" ? "dark" : "light";
}

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function readStoredTheme() {
  if (typeof window === "undefined") return "light";
  try {
    return normalizeTheme(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return "light";
  }
}

export function applyTheme(next, { animate = false } = {}) {
  const theme = normalizeTheme(next);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    if (animate && !reducedMotion()) {
      root.classList.add("is-theme-switching");
      window.clearTimeout(transitionTimer);
      transitionTimer = window.setTimeout(() => {
        root.classList.remove("is-theme-switching");
      }, 300);
    }
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_META[theme]);
  }
  return theme;
}

export function initTheme() {
  return applyTheme(readStoredTheme(), { animate: false });
}

export function setAppTheme(next, options = { animate: true }) {
  const theme = applyTheme(next, options);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
  for (const listener of listeners) listener(theme);
  return theme;
}

export function useTheme() {
  const [theme, setThemeState] = useState(() => {
    if (
      typeof document !== "undefined" &&
      document.documentElement.dataset.theme
    ) {
      return normalizeTheme(document.documentElement.dataset.theme);
    }
    return readStoredTheme();
  });

  useEffect(() => {
    const sync = (next) => setThemeState(normalizeTheme(next));
    listeners.add(sync);

    function onStorage(event) {
      if (event.key !== STORAGE_KEY) return;
      const next = applyTheme(event.newValue, { animate: false });
      setThemeState(next);
    }
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setTheme = useCallback((next) => {
    setAppTheme(next, { animate: true });
  }, []);

  const toggleTheme = useCallback(() => {
    setAppTheme(theme === "dark" ? "light" : "dark", { animate: true });
  }, [theme]);

  return { theme, isDark: theme === "dark", setTheme, toggleTheme };
}

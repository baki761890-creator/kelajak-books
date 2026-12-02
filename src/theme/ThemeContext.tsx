import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

export type DisplayTheme = 'paper' | 'sepia' | 'night';

const DISPLAY_THEME_STORAGE_KEY = 'kelajak_display_theme_v1';

interface ThemeContextValue {
  theme: DisplayTheme;
  setTheme: (theme: DisplayTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): DisplayTheme {
  try {
    const saved = localStorage.getItem(DISPLAY_THEME_STORAGE_KEY);
    if (saved === 'paper' || saved === 'sepia' || saved === 'night') {
      return saved;
    }
  } catch {
    // Ignore storage issues
  }
  return 'paper';
}

function applyThemeToDocument(theme: DisplayTheme) {
  const root = document.documentElement;
  root.classList.remove('dark', 'theme-sepia');
  if (theme === 'night') {
    root.classList.add('dark');
  } else if (theme === 'sepia') {
    root.classList.add('theme-sepia');
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<DisplayTheme>(() => {
    const initial = readInitialTheme();
    if (typeof document !== 'undefined') {
      applyThemeToDocument(initial);
    }
    return initial;
  });

  const setTheme = (next: DisplayTheme) => {
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      localStorage.setItem(DISPLAY_THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage issues
    }
  };

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useDisplayTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useDisplayTheme must be used within ThemeProvider');
  }
  return ctx;
}

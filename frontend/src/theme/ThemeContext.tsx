import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "../components/Icon";

export type ThemeMode = "dark" | "beige";

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function storedTheme(): ThemeMode {
  return localStorage.getItem("angelys.theme") === "beige" ? "beige" : "dark";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(storedTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme === "dark" ? "dark" : "light";
    localStorage.setItem("angelys.theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => current === "dark" ? "beige" : "dark");
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme debe usarse dentro de ThemeProvider");
  return value;
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "dark" ? "beige" : "dark";
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={`Cambiar a modo ${nextTheme === "beige" ? "estándar beige" : "oscuro"}`}
      aria-pressed={theme === "beige"}
      title={`Modo ${nextTheme === "beige" ? "estándar beige" : "oscuro"}`}
    >
      <Icon className="theme-toggle__icon" name={theme === "dark" ? "sun" : "moon"} size={16} />
      <span className="theme-toggle__text">{theme === "dark" ? "Oscuro" : "Beige"}</span>
    </button>
  );
}

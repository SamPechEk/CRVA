import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "dark" ? "Modo claro" : "Modo oscuro";
  return (
    <button
      className="secondary theme-toggle print:hidden"
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={theme === "dark"}
      title={label}
    >
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      {label}
    </button>
  );
}

"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type Theme = "light" | "dark";
export type FontSize = "sm" | "md" | "lg";

export const FONT_SIZE_OPTIONS: {
  value: FontSize;
  label: string;
  short: string;
}[] = [
  { value: "sm", label: "Eng kichik", short: "A-" },
  { value: "md", label: "O'rtacha", short: "A" },
  { value: "lg", label: "Eng katta", short: "A+" },
];

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  fontSize: FontSize;
  setFontSize: (size: FontSize) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_STORAGE_KEY = "face-shop-theme";
const FONT_SIZE_STORAGE_KEY = "face-shop-font-size";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [fontSize, setFontSizeState] = useState<FontSize>("md");

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
      const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      const initialTheme: Theme = savedTheme ?? (prefersDark ? "dark" : "light");
      setTheme(initialTheme);
      document.documentElement.classList.toggle("dark", initialTheme === "dark");

      const savedSize = localStorage.getItem(FONT_SIZE_STORAGE_KEY) as FontSize | null;
      const initialSize: FontSize =
        savedSize === "sm" || savedSize === "md" || savedSize === "lg"
          ? savedSize
          : "md";
      setFontSizeState(initialSize);
      document.documentElement.dataset.fontSize = initialSize;
    } catch {
      document.documentElement.dataset.fontSize = "md";
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const setFontSize = (size: FontSize) => {
    setFontSizeState(size);
    document.documentElement.dataset.fontSize = size;
    try {
      localStorage.setItem(FONT_SIZE_STORAGE_KEY, size);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, fontSize, setFontSize }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme ThemeProvider ichida ishlatilishi kerak");
  return ctx;
}

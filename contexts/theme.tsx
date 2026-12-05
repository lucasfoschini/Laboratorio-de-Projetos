"use client";

import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  /** `origin`: elemento que disparou a troca (o pulso nasce no centro dele). */
  toggleTheme: (origin?: Element | null) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
});

const STORAGE_KEY = "@labativo:theme";
const EASE = "cubic-bezier(.7,0,.3,1)";
const DURATION = 700;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Escuro por padrão (identidade v2); o <html> já nasce com "dark" em app/layout.tsx.
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);
  const busy = useRef(false);

  // Carrega preferência salva no mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
    if (saved === "dark" || saved === "light") setTheme(saved);
    setMounted(true);
  }, []);

  // Aplica a classe no <html>
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme, mounted]);

  /**
   * Troca de tema "sinapse": o novo tema se espalha em círculo a partir do botão (View Transitions),
   * puxado por um anel de luz fósforo na frente da onda. Sem suporte ou com movimento reduzido: troca direta.
   */
  const toggleTheme = useCallback((origin?: Element | null) => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduce || busy.current) { setTheme(next); return; }

    const r0 = origin?.getBoundingClientRect();
    const x = r0 ? r0.left + r0.width / 2 : window.innerWidth - 40;
    const y = r0 ? r0.top + r0.height / 2 : 32;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    // Anel: elemento com view-transition-name próprio; o grupo dele interpola do ponto (0px) ao círculo final.
    const ring = document.createElement("div");
    ring.className = "theme-ring";
    const place = (r: number) => Object.assign(ring.style, { left: `${x - r}px`, top: `${y - r}px`, width: `${r * 2}px`, height: `${r * 2}px` });
    place(0);
    document.body.appendChild(ring);

    busy.current = true;
    // Sem transições de cor por elemento durante a onda: o novo tema entra já pronto, com borda nítida.
    document.documentElement.classList.add("theme-switching");
    const t = doc.startViewTransition(() => {
      flushSync(() => setTheme(next));
      document.documentElement.classList.toggle("dark", next === "dark");
      place(radius);
    });
    t.ready.then(() => {
      const root = document.documentElement;
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: DURATION, easing: EASE, pseudoElement: "::view-transition-new(root)" },
      );
      root.animate(
        { opacity: [0, 1, 1, 0], offset: [0, 0.08, 0.6, 1] } as unknown as Keyframe[],
        { duration: DURATION, easing: "linear", pseudoElement: "::view-transition-group(theme-ring)" },
      );
      // O tema antigo recua levemente enquanto é coberto: dá profundidade à onda.
      root.animate(
        { transform: ["scale(1)", "scale(0.985)"], filter: ["brightness(1)", "brightness(0.85)"] },
        { duration: DURATION, easing: EASE, pseudoElement: "::view-transition-old(root)" },
      );
    }).catch(() => {});
    t.finished.finally(() => { ring.remove(); busy.current = false; document.documentElement.classList.remove("theme-switching"); });
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

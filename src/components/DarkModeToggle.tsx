"use client";

import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { useTheme, type Appearance } from "@/contexts/ThemeContext";

export function useAppearanceToggle() {
  const { appearance, setAppearance } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = appearance === "dark";

  const toggle = useCallback(
    (event: MouseEvent<HTMLElement>) => {
      const next: Appearance = isDark ? "light" : "dark";
      const apply = () => {
        document.documentElement.classList.toggle("dark", next === "dark");
        setAppearance(next);
      };

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const start = document.startViewTransition?.bind(document);
      if (!start || reduce) {
        apply();
        return;
      }

      const x = event.clientX;
      const y = event.clientY;
      const end = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const transition = start(apply);
      void transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${end}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 420,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
    },
    [isDark, setAppearance]
  );

  return { isDark, mounted, toggle };
}

export default function DarkModeToggle() {
  const { t } = useTranslation();
  const { isDark, mounted, toggle } = useAppearanceToggle();
  const label = t("theme.toggle", { defaultValue: "Toggle theme" });

  return (
    <GlassButton
      type="button"
      size="md"
      tint={0.35}
      className="w-10 !px-0"
      onClick={toggle}
      aria-label={label}
    >
      <span key={mounted ? (isDark ? "dark" : "light") : "init"} className="rc-theme-toggle__icon">
        {mounted && isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
      </span>
    </GlassButton>
  );
}

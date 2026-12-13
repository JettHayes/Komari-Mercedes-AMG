"use client";

import { Check, Languages } from "lucide-react";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { resources } from "@/i18n/config";
import { useTheme } from "@/contexts/ThemeContext";
import { useTranslation } from "react-i18next";

export const SUPPORTED_LANGUAGES: { code: string; name: string }[] = Object.entries(resources)
  .filter(
    ([, res]) =>
      typeof res === "object" &&
      res !== null &&
      "name" in res &&
      typeof (res as { name?: unknown }).name === "string"
  )
  .map(([code, res]) => ({
    code,
    name: (res as { name: string }).name,
  }))
  .sort((a, b) => a.code.localeCompare(b.code));

const LanguageSwitch = () => {
  const { language, setLanguage } = useTheme();
  const { i18n, t } = useTranslation();
  const active = language || i18n.language;

  return (
    <GlassDropdownMenu over="edge" from="top">
      <GlassDropdownMenuTrigger
        aria-label={t("settings.general.title", { defaultValue: "Language" })}
        className="h-10 w-10 !px-0"
      >
        <Languages className="size-4" />
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent side="bottom" align="end">
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isActive = active === lang.code || active?.startsWith(lang.code);
          return (
            <GlassDropdownMenuItem
              key={lang.code}
              onSelect={() => setLanguage(lang.code)}
            >
              <span className="flex-1">{lang.name}</span>
              {isActive ? <Check className="size-4 text-[var(--amg-teal)]" /> : null}
            </GlassDropdownMenuItem>
          );
        })}
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
};

export default LanguageSwitch;

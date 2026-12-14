"use client";

import { useState } from "react";
import {
  useTheme,
  type AppearancePreference,
  type GuestDisplaySettings,
  type StatusCardsVisibility,
} from "@/contexts/ThemeContext";
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from "@/components/liquid-glass/glass-popover";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { toast } from "@/components/liquid-glass/glass-toast";
import {
  Calculator,
  Check,
  Languages,
  LayoutGrid,
  LayoutPanelLeft,
  List,
  Monitor,
  Moon,
  Save,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useStatusCardsVisibility } from "@/hooks/useStatusCardsVisibility";
import { useNodeViewMode } from "@/hooks/useNodeViewMode";
import { SUPPORTED_LANGUAGES } from "@/components/Language";
import { dispatchOpenRemainingValueCalculatorEvent } from "@/lib/remainingValueEvents";
import { cn } from "@/lib/utils";

const MODULE_KEYS: (keyof StatusCardsVisibility)[] = [
  "fleetKpi",
  "map",
  "clock",
  "alerts",
  "speedTrend",
  "region",
];

const MODULE_LABEL_KEYS: Record<keyof StatusCardsVisibility, string> = {
  fleetKpi: "raceControl.fleetKpi",
  map: "raceControl.map",
  clock: "raceControl.sessionClock",
  alerts: "raceControl.alerts",
  speedTrend: "raceControl.networkPace",
  region: "raceControl.regions",
};

const GUEST_DISPLAY_ITEMS: { key: keyof GuestDisplaySettings; labelKey: string }[] = [
  { key: "showPrice", labelKey: "raceControl.showPrices" },
  { key: "showExpiredAt", labelKey: "raceControl.showExpiration" },
  { key: "showNodeIp", labelKey: "raceControl.showNodeIp" },
];

const APPEARANCE_ITEMS: {
  value: AppearancePreference;
  icon: typeof Sun;
  labelKey: string;
}[] = [
  { value: "system", icon: Monitor, labelKey: "theme.system" },
  { value: "light", icon: Sun, labelKey: "theme.light" },
  { value: "dark", icon: Moon, labelKey: "theme.dark" },
];

const ThemeSwitcher = () => {
  const {
    themeConfig,
    appearance,
    appearancePreference,
    setAppearance,
    language,
    setLanguage,
    setShowRamDiskTotal,
    setShowVisitorBubble,
    isThemeSettingsAdmin,
    guestDisplay,
    rawGuestDisplay,
    setGuestDisplay,
    saveCurrentAsSiteDefault,
  } = useTheme();
  const { t, i18n } = useTranslation();
  const [statusCardsVisibility, updateStatusCardVisibility] = useStatusCardsVisibility();
  const [nodeViewMode, setNodeViewMode] = useNodeViewMode();
  const [savingDefaults, setSavingDefaults] = useState(false);

  const switchColor = appearance === "dark" ? "#00A19B" : "#008F8A";
  const activeLang = language || i18n.language;
  const canOpenCalculator = guestDisplay.showPrice && guestDisplay.showExpiredAt;

  const handleSaveDefaults = async () => {
    if (savingDefaults) return;
    setSavingDefaults(true);
    const ok = await saveCurrentAsSiteDefault();
    setSavingDefaults(false);
    if (ok) {
      toast.success(t("raceControl.savedAsDefault", { defaultValue: "Saved as site default" }));
    } else {
      toast.error(t("raceControl.saveFailed", { defaultValue: "Failed to save settings" }));
    }
  };

  return (
    <GlassPopover from="top">
      <GlassPopoverTrigger
        aria-label={t("themeCustomizer.themeSettings", { defaultValue: "Theme settings" })}
        className="!h-10 w-10 !px-0"
      >
        <Settings className="size-4" />
      </GlassPopoverTrigger>
      <GlassPopoverContent
        over="edge"
        side="bottom"
        align="end"
        className="w-[min(22rem,calc(100vw-1.5rem))] p-4"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <GlassPopoverTitle className="text-sm font-semibold">
            {t("themeCustomizer.themeSettings", { defaultValue: "Theme settings" })}
          </GlassPopoverTitle>
          <GlassPopoverClose className="h-7 px-3 text-xs">
            {t("common.done", { defaultValue: "Done" })}
          </GlassPopoverClose>
        </div>

        <div className="max-h-[min(68dvh,32rem)] space-y-4 overflow-y-auto overflow-x-hidden pr-1">
          {/* Mobile quick tools: Calculator + Language (hidden on md+ where NavBar shows them directly) */}
          <div className="space-y-3 border-b border-current/10 pb-3 md:hidden">
            {canOpenCalculator ? (
              <GlassPopoverClose
                className="w-full justify-start gap-2.5 px-3 text-xs"
                onClick={dispatchOpenRemainingValueCalculatorEvent}
              >
                <Calculator className="size-3.5" />
                {t("remainingValue.title", { defaultValue: "Remaining Value Calculator" })}
              </GlassPopoverClose>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium opacity-70">
                <Languages className="size-3.5" />
                <span>{t("settings.general.title", { defaultValue: "Language" })}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED_LANGUAGES.map((lang) => {
                  const selected = activeLang === lang.code || activeLang?.startsWith(lang.code);
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => setLanguage(lang.code)}
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "bg-[var(--amg-petronas)] text-white"
                          : "bg-current/8 hover:bg-current/14"
                      )}
                    >
                      {lang.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Appearance preference (Dark / Light / System) */}
          <div className="space-y-2">
            <div className="text-xs font-medium opacity-70">
              {t("raceControl.appearance", { defaultValue: "Appearance" })}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {APPEARANCE_ITEMS.map((item) => {
                const selected = appearancePreference === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setAppearance(item.value)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-[14px] border px-2 py-2 text-xs font-medium cursor-pointer transition-colors min-w-0",
                      selected
                        ? "border-[var(--amg-teal)] bg-[var(--amg-teal)]/14 text-current"
                        : "border-current/12 bg-current/[0.03] opacity-75 hover:opacity-100 hover:bg-current/[0.07]"
                    )}
                  >
                    <item.icon className="size-3.5 shrink-0" />
                    <span className="truncate">{t(item.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Node view density */}
          <div className="space-y-2">
            <div className="text-xs font-medium opacity-70">
              {t("raceControl.nodeView")}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { value: "auto", icon: Sparkles, labelKey: "raceControl.viewAuto" },
                  { value: "large", icon: LayoutPanelLeft, labelKey: "raceControl.viewLarge" },
                  { value: "grid", icon: LayoutGrid, labelKey: "raceControl.viewCompact" },
                  { value: "table", icon: List, labelKey: "raceControl.viewList" },
                ] as const
              ).map((item) => {
                const selected = nodeViewMode === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setNodeViewMode(item.value)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-[14px] border px-1.5 py-2 text-[11px] font-medium cursor-pointer transition-colors min-w-0",
                      selected
                        ? "border-[var(--amg-teal)] bg-[var(--amg-teal)]/14 text-current"
                        : "border-current/12 bg-current/[0.03] opacity-75 hover:opacity-100 hover:bg-current/[0.07]"
                    )}
                  >
                    <item.icon className="size-3.5 shrink-0" />
                    <span className="truncate max-w-full">{t(item.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overview modules */}
          <div className="space-y-2">
            <div className="text-xs font-medium opacity-70">
              {t("raceControl.overviewModules")}
            </div>
            <div className="space-y-2.5">
              {MODULE_KEYS.map((key) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium truncate">
                    {t(MODULE_LABEL_KEYS[key])}
                  </span>
                  <Switch
                    size="sm"
                    label=""
                    color={switchColor}
                    checked={statusCardsVisibility[key]}
                    onChange={(checked) => updateStatusCardVisibility(key, checked)}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Display options */}
          <div className="space-y-3 border-t border-current/10 pt-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[13px] font-medium">{t("raceControl.showTotals")}</div>
                <div className="text-[11px] opacity-65">{t("raceControl.showTotalsHint")}</div>
              </div>
              <Switch
                size="sm"
                label=""
                color={switchColor}
                checked={themeConfig.showRamDiskTotal}
                onChange={setShowRamDiskTotal}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-medium truncate">
                {t("raceControl.showVisitorBubble", { defaultValue: "Visitor Widget" })}
              </span>
              <Switch
                size="sm"
                label=""
                color={switchColor}
                checked={themeConfig.showVisitorBubble}
                onChange={setShowVisitorBubble}
              />
            </div>
          </div>

          {/* Admin-only guest display toggles + Save current view as site default */}
          {isThemeSettingsAdmin ? (
            <div className="space-y-2.5 border-t border-current/10 pt-3">
              <div>
                <div className="text-xs font-medium opacity-70">
                  {t("raceControl.guestDisplay")}
                </div>
                <div className="mt-0.5 text-[11px] opacity-60">
                  {t("raceControl.guestDisplayHint", {
                    defaultValue: "Always visible to admins; toggles apply to guests only",
                  })}
                </div>
              </div>
              {GUEST_DISPLAY_ITEMS.map(({ key, labelKey }) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium truncate">{t(labelKey)}</span>
                  <Switch
                    size="sm"
                    label=""
                    color={switchColor}
                    checked={rawGuestDisplay[key]}
                    onChange={(checked) => setGuestDisplay(key, checked)}
                  />
                </div>
              ))}

              <button
                type="button"
                disabled={savingDefaults}
                onClick={() => void handleSaveDefaults()}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-[14px] border border-[var(--amg-teal)]/40 bg-[var(--amg-teal)]/14 px-3 py-2 text-xs font-semibold text-current transition-colors hover:bg-[var(--amg-teal)]/22 disabled:opacity-50 cursor-pointer"
              >
                {savingDefaults ? (
                  <Check className="size-3.5 animate-pulse" />
                ) : (
                  <Save className="size-3.5" />
                )}
                <span>
                  {t("raceControl.saveAsDefault", { defaultValue: "Save current as site default" })}
                </span>
              </button>
            </div>
          ) : null}
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  );
};

export default ThemeSwitcher;

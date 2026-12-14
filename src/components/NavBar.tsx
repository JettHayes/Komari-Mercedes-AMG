"use client";

import LanguageSwitch from "./Language";
import LoginDialog from "./Login";
import ThemeSwitcher from "./ThemeSwitcher";
import { useAppearanceToggle } from "./DarkModeToggle";
import SpaLink from "./SpaLink";
import { Calculator, Moon, Sun } from "lucide-react";
import {
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from "@/components/liquid-glass/glass-button-group";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useNodeList } from "@/contexts/NodeListContext";
import { useTranslation } from "react-i18next";
import { dispatchOpenRemainingValueCalculatorEvent } from "@/lib/remainingValueEvents";

const BRAND_LOGO_URL = "/assets/aperture-logo.png";

const NavBar = () => {
  const { publicInfo } = usePublicInfo();
  const { guestDisplay, themeConfig } = useTheme();
  const { live_data } = useLiveData();
  const { nodeList } = useNodeList();
  const { t } = useTranslation();
  const { isDark, mounted, toggle } = useAppearanceToggle();

  const online = live_data?.data?.online?.length ?? 0;
  const total = nodeList?.length ?? 0;
  const showCalculator = guestDisplay.showPrice && guestDisplay.showExpiredAt;
  const customBrand = themeConfig.brandTitle.trim() || publicInfo?.sitename?.trim() || "";

  return (
    <header className="rc-nav-wrap">
      <nav className="rc-nav">
        <div className="flex h-14 items-center justify-between gap-2 px-3 sm:h-15 sm:px-4 md:px-5">
          {/* Brand + Live status capsule */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <SpaLink href="/" className="rc-brand">
              <img src={BRAND_LOGO_URL} alt={t("raceControl.logoAlt")} />
              {customBrand ? (
                <span className="rc-brand-title max-w-[104px] min-[400px]:max-w-[145px] sm:max-w-[240px] lg:max-w-[320px]">
                  {customBrand}
                </span>
              ) : (
                <>
                  <span className="rc-brand-title hidden sm:inline">
                    {t("raceControl.navBrandFull")}
                  </span>
                  <span className="rc-brand-title sm:hidden">
                    {t("raceControl.navBrandCompact")}
                  </span>
                </>
              )}
            </SpaLink>

            <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--amg-glass-border)] bg-[var(--amg-subtle-surface)] px-2 sm:px-2.5 py-1">
              <span
                className="rc-live-dot"
                data-offline={total > 0 && online === 0 ? "true" : undefined}
              />
              <span className="rc-mono text-xs font-semibold text-foreground">
                {online}
                {total > 0 ? <span className="text-muted-foreground font-normal">/{total}</span> : null}
              </span>
            </div>
          </div>

          {/* Right action row: unified 40px Liquid Glass controls with >=8px gaps */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Desktop/Tablet grouped utility glass body */}
            <div className="hidden md:flex items-center gap-2">
              <GlassButtonGroup
                aria-label={t("themeCustomizer.themeSettings", { defaultValue: "Quick controls" })}
                material="clear"
                size="md"
                tint={0.35}
              >
                <GlassButtonGroupItem
                  aria-label={t("theme.toggle", { defaultValue: "Toggle theme" })}
                  className="px-0"
                  onClick={toggle}
                >
                  <span
                    key={mounted ? (isDark ? "dark" : "light") : "init"}
                    className="rc-theme-toggle__icon"
                  >
                    {mounted && isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
                  </span>
                </GlassButtonGroupItem>

                {showCalculator ? (
                  <>
                    <GlassButtonGroupSeparator />
                    <GlassButtonGroupItem
                      aria-label={t("remainingValue.title", {
                        defaultValue: "Remaining Value Calculator",
                      })}
                      className="px-0"
                      onClick={dispatchOpenRemainingValueCalculatorEvent}
                    >
                      <Calculator className="size-4" />
                    </GlassButtonGroupItem>
                  </>
                ) : null}
              </GlassButtonGroup>

              <LanguageSwitch />
            </div>

            {/* Mobile compact theme toggle (language + calculator live cleanly inside ThemeSwitcher popover on mobile) */}
            <div className="flex md:hidden">
              <GlassButtonGroup
                aria-label={t("theme.toggle", { defaultValue: "Theme" })}
                material="clear"
                size="md"
                tint={0.35}
              >
                <GlassButtonGroupItem
                  aria-label={t("theme.toggle", { defaultValue: "Toggle theme" })}
                  className="px-0"
                  onClick={toggle}
                >
                  <span
                    key={mounted ? (isDark ? "dark" : "light") : "init"}
                    className="rc-theme-toggle__icon"
                  >
                    {mounted && isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
                  </span>
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </div>

            <ThemeSwitcher />

            {publicInfo?.private_site ? (
              <LoginDialog
                autoOpen={publicInfo?.private_site}
                info={t("common.private_site")}
                onLoginSuccess={() => {
                  window.location.reload();
                }}
              />
            ) : (
              <LoginDialog />
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default NavBar;

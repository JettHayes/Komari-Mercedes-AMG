"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Calendar,
  Check,
  Copy,
  Globe,
  Laptop,
  Monitor,
  Network,
  Radio,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/contexts/ThemeContext";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { toast } from "@/components/liquid-glass/glass-toast";

const LOGO_URL = "/assets/aperture-logo.png";

type DeviceFormFactor = "mobile" | "tablet" | "desktop";

interface ClientEnvironment {
  osLabel: string;
  browser: string;
  formFactor: DeviceFormFactor;
  isTouchPrimary: boolean;
}

type NavigatorWithUAData = Navigator & {
  userAgentData?: {
    mobile?: boolean;
    platform?: string;
    brands?: Array<{ brand: string; version: string }>;
  };
};

function detectClientEnvironment(
  t: (key: string, options?: { defaultValue?: string }) => string
): ClientEnvironment {
  const nav = navigator as NavigatorWithUAData;
  const ua = nav.userAgent || "";
  const uaData = nav.userAgentData;
  const maxTouch = nav.maxTouchPoints || 0;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const noHover = window.matchMedia("(hover: none)").matches;
  const isTouchPrimary = coarsePointer && noHover;

  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/MiuiBrowser|XiaoMi/i.test(ua)) browser = "Xiaomi Browser";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/OPR\//i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua)) browser = "Safari";

  const isAndroidUA = /android/i.test(ua) || uaData?.platform === "Android";
  const isIPhoneUA = /iPhone|iPod/i.test(ua);
  const isIPadUA = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && maxTouch > 1);
  const isLinuxDesktopUA = /Linux/i.test(ua) && !isAndroidUA;
  const isWindowsUA = /Windows/i.test(ua) || uaData?.platform === "Windows";
  const isMacUA = /Macintosh|Mac OS X/i.test(ua) && !isIPadUA;

  if (isIPhoneUA) {
    return { osLabel: "iOS", browser, formFactor: "mobile", isTouchPrimary };
  }

  if (isIPadUA) {
    return { osLabel: "iPadOS", browser, formFactor: "tablet", isTouchPrimary };
  }

  if (isAndroidUA) {
    const isPhone = /Mobile/i.test(ua) || uaData?.mobile === true;
    return {
      osLabel: isPhone ? "Android" : "Android Tablet",
      browser,
      formFactor: isPhone ? "mobile" : "tablet",
      isTouchPrimary,
    };
  }

  // Android / Xiaomi Pad with Browser PC Mode enabled typically spoofs X11; Linux x86_64
  // while keeping hardware touch signals (maxTouchPoints > 1, pointer: coarse, hover: none).
  if (isLinuxDesktopUA && maxTouch > 1 && isTouchPrimary) {
    return {
      osLabel: t("raceControl.deviceTabletPc", { defaultValue: "Tablet (Desktop mode)" }),
      browser,
      formFactor: "tablet",
      isTouchPrimary,
    };
  }

  if (isWindowsUA) {
    return {
      osLabel: isTouchPrimary
        ? `Windows · ${t("raceControl.deviceTouchDesktop", { defaultValue: "Touch" })}`
        : "Windows",
      browser,
      formFactor: isTouchPrimary ? "tablet" : "desktop",
      isTouchPrimary,
    };
  }

  if (isMacUA) {
    return { osLabel: "macOS", browser, formFactor: "desktop", isTouchPrimary };
  }

  if (isLinuxDesktopUA) {
    return { osLabel: "Linux", browser, formFactor: "desktop", isTouchPrimary };
  }

  return {
    osLabel: t("raceControl.unknown", { defaultValue: "Unknown" }),
    browser,
    formFactor: isTouchPrimary ? "tablet" : "desktop",
    isTouchPrimary,
  };
}

async function fetchVisitorIp(): Promise<string | null> {
  const endpoints: [string, (response: Response) => Promise<string | null>][] = [
    ["https://api.ip.sb/ip", async (response) => (await response.text()).trim()],
    [
      "https://ipwho.is",
      async (response) => {
        const data = await response.json();
        return data?.success ? data.ip : null;
      },
    ],
    [
      "https://api.ipify.org?format=json",
      async (response) => (await response.json()).ip,
    ],
  ];
  for (const [url, parse] of endpoints) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (response.ok) {
        const ip = await parse(response);
        if (ip) return ip;
      }
    } catch {
      /* try next */
    }
  }
  return null;
}

const EASE_SILKY = [0.16, 1, 0.3, 1] as const;

export default function WelcomeBubble() {
  const { t, i18n } = useTranslation();
  const { themeConfig, isThemeLoaded } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [env, setEnv] = useState<ClientEnvironment>({
    osLabel: "—",
    browser: "—",
    formFactor: "desktop",
    isTouchPrimary: false,
  });
  const [ip, setIp] = useState("...");
  const ipFetchedRef = useRef(false);
  const [copied, setCopied] = useState(false);
  const [dateText, setDateText] = useState("");

  const enabled = isThemeLoaded && themeConfig.showVisitorBubble;

  useEffect(() => {
    setMounted(true);
    setEnv(detectClientEnvironment(t));
    // Run once on mount for client environment snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mounted || !enabled) return;

    // Only auto-open on non-touch wide desktop viewports so phones and PC-mode tablets stay unobstructed.
    const isDesktopMouse =
      window.innerWidth >= 1024 &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const timer = window.setTimeout(() => {
      if (isDesktopMouse) setOpen(true);
    }, 700);

    if (!ipFetchedRef.current) {
      ipFetchedRef.current = true;
      void fetchVisitorIp().then((value) => {
        setIp(value || "—");
      });
    }

    return () => window.clearTimeout(timer);
  }, [enabled, mounted]);

  useEffect(() => {
    if (!mounted) return;
    setEnv(detectClientEnvironment(t));
    const locale = i18n.language?.replace("_", "-") || undefined;
    setDateText(
      new Date().toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    );
  }, [i18n.language, mounted, t]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const handleCopyIp = async () => {
    if (!ip || ip === "..." || ip === "—") return;
    try {
      await navigator.clipboard.writeText(ip);
      setCopied(true);
      toast.success(t("raceControl.visitorCopied", { defaultValue: "IP copied" }));
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  if (!mounted || !enabled) return null;

  const DeviceIcon =
    env.formFactor === "mobile"
      ? Smartphone
      : env.formFactor === "tablet"
        ? Tablet
        : env.osLabel.includes("macOS")
          ? Laptop
          : Monitor;

  const rowInitial = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, transform: "translate3d(0, 5px, 0)" };
  const rowAnimate = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 1, transform: "translate3d(0, 0, 0)" };

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-40 max-w-[calc(100vw-2rem)]">
      <div className="relative">
        {/* Keep the Liquid Glass pill mounted so toggling never re-triggers a WebGL DOM snapshot */}
        <motion.div
          style={{ transformOrigin: "bottom left" }}
          initial={false}
          animate={
            open
              ? prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, transform: "translate3d(0, 4px, 0) scale(0.9)" }
              : prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
          }
          transition={{
            duration: prefersReducedMotion ? 0.1 : open ? 0.14 : 0.22,
            delay: prefersReducedMotion ? 0 : open ? 0 : 0.08,
            ease: EASE_SILKY,
          }}
          className={open ? "pointer-events-none select-none" : "pointer-events-auto"}
          aria-hidden={open}
        >
          <GlassButton
            size="sm"
            tint={0.4}
            icon={<Radio className="size-3.5 text-[var(--amg-teal)]" />}
            iconPosition="start"
            onClick={() => setOpen(true)}
            tabIndex={open ? -1 : 0}
            aria-expanded={open}
            aria-label={t("raceControl.visitorStatus", { defaultValue: "Visitor Info" })}
            className={env.isTouchPrimary ? "opacity-90" : undefined}
          >
            {t("raceControl.visitorStatus", { defaultValue: "Visitor Info" })}
          </GlassButton>
        </motion.div>

        {/* GPU frosted panel marked with data-glass-skip so GlassButton never snapshots card text */}
        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              key="visitor-panel"
              data-glass-skip=""
              style={{ transformOrigin: "bottom left", willChange: "transform, opacity" }}
              className="absolute bottom-0 left-0 w-[min(324px,calc(100vw-2rem))]"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translate3d(-2px, 10px, 0) scale(0.93)" }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, transform: "translate3d(-2px, 8px, 0) scale(0.94)" }
              }
              transition={{
                duration: prefersReducedMotion ? 0.1 : 0.24,
                ease: EASE_SILKY,
              }}
            >
              <div className="rc-panel rc-panel--floating rounded-[24px] p-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--amg-glass-border)]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--amg-subtle-surface)]">
                      <img
                        src={LOGO_URL}
                        alt=""
                        className="size-5 object-contain dark:invert"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground truncate">
                        <span className="rc-live-dot" />
                        <span className="truncate">
                          {t("raceControl.visitorReady", { defaultValue: "Connection Status" })}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {t("raceControl.visitorSubtitle", {
                          defaultValue: "Client network & environment",
                        })}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={t("common.close", { defaultValue: "Close" })}
                    className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--amg-subtle-surface)] text-muted-foreground transition-[color,transform,background-color] duration-150 hover:text-foreground hover:bg-[var(--amg-focus-row)] active:scale-92"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                  <motion.div
                    initial={rowInitial}
                    animate={rowAnimate}
                    transition={{
                      duration: 0.2,
                      delay: prefersReducedMotion ? 0 : 0.03,
                      ease: EASE_SILKY,
                    }}
                    className="flex items-center gap-1.5 min-w-0 rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2"
                  >
                    <DeviceIcon className="size-3.5 shrink-0 text-[var(--amg-teal)]" />
                    <dd className="truncate font-medium text-foreground" title={env.osLabel}>
                      {env.osLabel}
                    </dd>
                  </motion.div>

                  <motion.div
                    initial={rowInitial}
                    animate={rowAnimate}
                    transition={{
                      duration: 0.2,
                      delay: prefersReducedMotion ? 0 : 0.06,
                      ease: EASE_SILKY,
                    }}
                    className="flex items-center gap-1.5 min-w-0 rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2"
                  >
                    <Globe className="size-3.5 shrink-0 text-[var(--amg-teal)]" />
                    <dd className="truncate font-medium text-foreground" title={env.browser}>
                      {env.browser}
                    </dd>
                  </motion.div>

                  <motion.div
                    initial={rowInitial}
                    animate={rowAnimate}
                    transition={{
                      duration: 0.2,
                      delay: prefersReducedMotion ? 0 : 0.09,
                      ease: EASE_SILKY,
                    }}
                    className="col-span-2"
                  >
                    <button
                      type="button"
                      onClick={() => void handleCopyIp()}
                      title={t("raceControl.visitorCopyIp", { defaultValue: "Click to copy IP" })}
                      className="flex w-full items-center justify-between gap-2 rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 text-left transition-colors duration-150 hover:bg-[var(--amg-focus-row)] cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Network className="size-3.5 shrink-0 text-[var(--amg-teal)]" />
                        <span className="rc-mono truncate text-foreground/90">{ip}</span>
                      </span>
                      {ip !== "..." && ip !== "—" ? (
                        copied ? (
                          <Check className="size-3.5 shrink-0 text-[var(--amg-ok)]" />
                        ) : (
                          <Copy className="size-3 shrink-0 text-muted-foreground" />
                        )
                      ) : null}
                    </button>
                  </motion.div>

                  <motion.div
                    initial={rowInitial}
                    animate={rowAnimate}
                    transition={{
                      duration: 0.2,
                      delay: prefersReducedMotion ? 0 : 0.12,
                      ease: EASE_SILKY,
                    }}
                    className="col-span-2 flex items-center gap-1.5 min-w-0 px-1 pt-0.5 text-muted-foreground"
                  >
                    <Calendar className="size-3.5 shrink-0 text-[var(--amg-teal)]" />
                    <dd className="truncate">{dateText}</dd>
                  </motion.div>
                </dl>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

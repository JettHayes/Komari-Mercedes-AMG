import * as React from "react";

export type ViewportTier = "mobile" | "tablet" | "desktop";

const MOBILE_BREAKPOINT = 768;
const DESKTOP_BREAKPOINT = 1024;
const TABLET_MAX_WIDTH = 1366;

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

function detectViewportTier(): ViewportTier {
  if (typeof window === "undefined") return "desktop";

  const width = window.innerWidth;
  if (width < MOBILE_BREAKPOINT) return "mobile";
  if (width < DESKTOP_BREAKPOINT) return "tablet";

  // Tablets in landscape or browser PC/Desktop mode (e.g. iPadOS, Xiaomi Pad PC mode)
  // report >= 1024px CSS width while preserving touch-primary pointer signals.
  const isTouchPrimary =
    window.matchMedia("(pointer: coarse)").matches &&
    window.matchMedia("(hover: none)").matches;
  const maxTouch = navigator.maxTouchPoints || 0;
  const ua = navigator.userAgent || "";
  const isTabletUA =
    /iPad/i.test(ua) ||
    (/Macintosh/i.test(ua) && maxTouch > 1) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua));

  if (width <= TABLET_MAX_WIDTH && (isTouchPrimary || isTabletUA)) {
    return "tablet";
  }

  return "desktop";
}

export function useViewportTier(): ViewportTier {
  const [tier, setTier] = React.useState<ViewportTier>("desktop");

  useIsomorphicLayoutEffect(() => {
    const sync = () => setTier(detectViewportTier());
    sync();

    const queries = [
      window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`),
      window.matchMedia(`(max-width: ${DESKTOP_BREAKPOINT - 1}px)`),
      window.matchMedia(`(max-width: ${TABLET_MAX_WIDTH}px)`),
      window.matchMedia("(pointer: coarse)"),
    ];
    queries.forEach((mql) => mql.addEventListener("change", sync));
    window.addEventListener("resize", sync);

    return () => {
      queries.forEach((mql) => mql.removeEventListener("change", sync));
      window.removeEventListener("resize", sync);
    };
  }, []);

  return tier;
}

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined);

  useIsomorphicLayoutEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    onChange();
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return !!isMobile;
}

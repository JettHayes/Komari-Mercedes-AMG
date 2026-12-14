"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from "react";
import { useTheme as useNextTheme } from "next-themes";
import { updateSettings } from "@/lib/api";
import i18n, {
  DEFAULT_LANGUAGE,
  detectBrowserLanguage,
  detectExplicitLanguage,
  normalizeLanguage,
} from "@/i18n/config";

export type NodeViewMode = "auto" | "grid" | "table" | "large";
export type Appearance = "light" | "dark";
export type AppearancePreference = "light" | "dark" | "system";
export type WallpaperIntensity = "off" | "subtle" | "balanced" | "vivid";

export interface ThemeConfig {
  showRamDiskTotal: boolean;
  brandTitle: string;
  customWallpaper: string;
  wallpaperIntensity: WallpaperIntensity;
  globeAutoRotate: boolean;
  showVisitorBubble: boolean;
  showLiveLatency: boolean;
}

/** Overview module visibility */
export type StatusCardsVisibility = {
  clock: boolean;
  fleetKpi: boolean;
  alerts: boolean;
  speedTrend: boolean;
  map: boolean;
  region: boolean;
};

export type GuestDisplaySettings = {
  showPrice: boolean;
  showExpiredAt: boolean;
  showNodeIp: boolean;
};

export interface ManagedThemeSettings extends Partial<ThemeConfig> {
  statusCardsVisibility?: Partial<StatusCardsVisibility>;
  guestDisplay?: Partial<GuestDisplaySettings>;
  nodeViewMode?: NodeViewMode;
  appearance?: AppearancePreference;
  language?: string;
  offlineServerPosition?: "First" | "Keep" | "Last";
}

interface ThemeContextType {
  themeConfig: ThemeConfig;
  managedThemeSettings: ManagedThemeSettings;
  isThemeSettingsAdmin: boolean;
  isThemeLoaded: boolean;
  isLoggedIn: boolean;
  statusCardsVisibility: StatusCardsVisibility;
  /** Effective display permissions for current viewer (admins always see everything) */
  guestDisplay: GuestDisplaySettings;
  /** Raw guest-display settings stored in backend (for admin toggle UI) */
  rawGuestDisplay: GuestDisplaySettings;
  nodeViewMode: NodeViewMode;
  /** Resolved concrete theme ("light" | "dark") */
  appearance: Appearance;
  /** Selected appearance preference ("light" | "dark" | "system") */
  appearancePreference: AppearancePreference;
  language: string;
  setShowRamDiskTotal: (show: boolean) => void;
  setShowVisitorBubble: (show: boolean) => void;
  setStatusCardVisibility: (key: keyof StatusCardsVisibility, checked: boolean) => void;
  setGuestDisplay: (key: keyof GuestDisplaySettings, checked: boolean) => void;
  setNodeViewMode: (value: NodeViewMode) => void;
  setAppearance: (value: AppearancePreference) => void;
  setLanguage: (value: string) => void;
  saveCurrentAsSiteDefault: () => Promise<boolean>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_OVERRIDES_STORAGE_KEY = "komari-theme-config-overrides";
const STATUS_CARDS_STORAGE_KEY = "statusCardsVisibility";
const NODE_VIEW_STORAGE_KEY = "nodeViewMode";
const APPEARANCE_STORAGE_KEY = "komari-appearance";
const LANGUAGE_STORAGE_KEY = "komari-language";
const LOCAL_OVERRIDE_BASE_SIGNATURE_KEY = "komari-theme-local-override-base";

const NODE_VIEW_MODES: NodeViewMode[] = ["auto", "grid", "table", "large"];
const APPEARANCE_PREFERENCES: AppearancePreference[] = ["light", "dark", "system"];
const WALLPAPER_INTENSITIES: WallpaperIntensity[] = ["off", "subtle", "balanced", "vivid"];
const MODULE_KEYS: (keyof StatusCardsVisibility)[] = [
  "clock",
  "fleetKpi",
  "alerts",
  "speedTrend",
  "map",
  "region",
];
const GUEST_KEYS: (keyof GuestDisplaySettings)[] = [
  "showPrice",
  "showExpiredAt",
  "showNodeIp",
];

const DEFAULT_THEME_CONFIG: ThemeConfig = {
  showRamDiskTotal: true,
  brandTitle: "",
  customWallpaper: "",
  wallpaperIntensity: "balanced",
  globeAutoRotate: true,
  showVisitorBubble: true,
  showLiveLatency: true,
};

export const DEFAULT_STATUS_CARDS_VISIBILITY: StatusCardsVisibility = {
  clock: true,
  fleetKpi: true,
  alerts: true,
  speedTrend: true,
  map: true,
  region: true,
};

export const DEFAULT_GUEST_DISPLAY_SETTINGS: GuestDisplaySettings = {
  showPrice: true,
  showExpiredAt: true,
  showNodeIp: false,
};

export const DEFAULT_NODE_VIEW_MODE: NodeViewMode = "auto";
export const DEFAULT_APPEARANCE: AppearancePreference = "system";

type AdminState = "loading" | "yes" | "no";

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function readJsonStorage(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const item = window.localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch {
    return null;
  }
}

function writeJsonStorage(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    if (isRecord(value) && Object.keys(value).length === 0) {
      window.localStorage.removeItem(key);
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

function writeStringStorage(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function removeStorage(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function pickBoolean(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function pickString(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() : undefined;
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}

function readDottedValue(source: Record<string, unknown>, path: string): unknown {
  if (path in source) return source[path];
  const parts = path.split(".");
  let cur: unknown = source;
  for (const part of parts) {
    if (!isRecord(cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

function parseThemeSettings(raw: unknown): ManagedThemeSettings {
  const source = isRecord(raw) ? raw : {};
  const result: ManagedThemeSettings = {};

  const showRamDiskTotal = pickBoolean(source.showRamDiskTotal);
  if (showRamDiskTotal !== undefined) result.showRamDiskTotal = showRamDiskTotal;

  const brandTitle = pickString(source.brandTitle);
  if (brandTitle !== undefined) result.brandTitle = brandTitle;

  const customWallpaper = pickString(source.customWallpaper);
  if (customWallpaper !== undefined) result.customWallpaper = customWallpaper;

  const wallpaperIntensity = pickEnum(source.wallpaperIntensity, WALLPAPER_INTENSITIES);
  if (wallpaperIntensity) result.wallpaperIntensity = wallpaperIntensity;

  const globeAutoRotate = pickBoolean(source.globeAutoRotate);
  if (globeAutoRotate !== undefined) result.globeAutoRotate = globeAutoRotate;

  const showVisitorBubble = pickBoolean(source.showVisitorBubble);
  if (showVisitorBubble !== undefined) result.showVisitorBubble = showVisitorBubble;

  const showLiveLatency = pickBoolean(source.showLiveLatency);
  if (showLiveLatency !== undefined) result.showLiveLatency = showLiveLatency;

  const nodeViewMode = pickEnum(source.nodeViewMode, NODE_VIEW_MODES);
  if (nodeViewMode) result.nodeViewMode = nodeViewMode;

  const offlineServerPosition = pickEnum(source.offlineServerPosition, [
    "First",
    "Keep",
    "Last",
  ] as const);
  if (offlineServerPosition) result.offlineServerPosition = offlineServerPosition;

  const appearance = pickEnum(source.appearance, APPEARANCE_PREFERENCES);
  if (appearance) result.appearance = appearance;

  if (typeof source.language === "string") {
    const trimmed = source.language.trim();
    if (trimmed.toLowerCase() === "auto") {
      result.language = "auto";
    } else {
      const normalized = normalizeLanguage(trimmed);
      if (normalized) result.language = normalized;
    }
  }

  const statusCardsVisibility: Partial<StatusCardsVisibility> = {};
  for (const key of MODULE_KEYS) {
    const value = pickBoolean(readDottedValue(source, `statusCardsVisibility.${key}`));
    if (value !== undefined) statusCardsVisibility[key] = value;
  }
  // Migrate legacy mapView -> map
  if (statusCardsVisibility.map === undefined) {
    const legacyMap = pickBoolean(readDottedValue(source, "statusCardsVisibility.mapView"));
    if (legacyMap !== undefined) statusCardsVisibility.map = legacyMap;
  }
  if (Object.keys(statusCardsVisibility).length > 0) {
    result.statusCardsVisibility = statusCardsVisibility;
  }

  const guestDisplay: Partial<GuestDisplaySettings> = {};
  for (const key of GUEST_KEYS) {
    const value = pickBoolean(readDottedValue(source, `guestDisplay.${key}`));
    if (value !== undefined) guestDisplay[key] = value;
  }
  if (Object.keys(guestDisplay).length > 0) result.guestDisplay = guestDisplay;

  return result;
}

function sanitizeLocalOverrides(raw: unknown): Partial<ThemeConfig> {
  if (!isRecord(raw)) return {};
  const next: Partial<ThemeConfig> = {};
  const showRamDiskTotal = pickBoolean(raw.showRamDiskTotal);
  if (showRamDiskTotal !== undefined) next.showRamDiskTotal = showRamDiskTotal;
  const showVisitorBubble = pickBoolean(raw.showVisitorBubble);
  if (showVisitorBubble !== undefined) next.showVisitorBubble = showVisitorBubble;
  return next;
}

function sanitizeModuleOverrides(raw: unknown): Partial<StatusCardsVisibility> {
  if (!isRecord(raw)) return {};
  const next: Partial<StatusCardsVisibility> = {};
  for (const key of MODULE_KEYS) {
    const value = pickBoolean(raw[key]);
    if (value !== undefined) next[key] = value;
  }
  return next;
}

function deepMergeSettings(
  base: ManagedThemeSettings,
  patch: ManagedThemeSettings
): ManagedThemeSettings {
  return {
    ...base,
    ...patch,
    statusCardsVisibility: {
      ...(base.statusCardsVisibility || {}),
      ...(patch.statusCardsVisibility || {}),
    },
    guestDisplay: {
      ...(base.guestDisplay || {}),
      ...(patch.guestDisplay || {}),
    },
  };
}

function flattenForApi(settings: ManagedThemeSettings): Record<string, unknown> {
  const next: Record<string, unknown> = { ...settings };
  if (settings.statusCardsVisibility) {
    delete next.statusCardsVisibility;
    for (const [key, value] of Object.entries(settings.statusCardsVisibility)) {
      next[`statusCardsVisibility.${key}`] = value;
    }
  }
  if (settings.guestDisplay) {
    delete next.guestDisplay;
    for (const [key, value] of Object.entries(settings.guestDisplay)) {
      next[`guestDisplay.${key}`] = value;
    }
  }
  return next;
}

function clearAllLocalOverrides() {
  removeStorage(THEME_OVERRIDES_STORAGE_KEY);
  removeStorage(STATUS_CARDS_STORAGE_KEY);
  removeStorage(NODE_VIEW_STORAGE_KEY);
  removeStorage(APPEARANCE_STORAGE_KEY);
  removeStorage(LANGUAGE_STORAGE_KEY);
}

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const { setTheme: setNextTheme } = useNextTheme();
  const [managedThemeSettings, setManagedThemeSettings] = useState<ManagedThemeSettings>({});
  const [localThemeOverrides, setLocalThemeOverrides] = useState<Partial<ThemeConfig>>({});
  const [localStatusCardsOverrides, setLocalStatusCardsOverrides] = useState<
    Partial<StatusCardsVisibility>
  >({});
  const [localNodeViewOverride, setLocalNodeViewOverride] = useState<NodeViewMode | undefined>();
  const [localAppearanceOverride, setLocalAppearanceOverride] = useState<
    AppearancePreference | undefined
  >();
  const [localLanguageOverride, setLocalLanguageOverride] = useState<string | undefined>();
  const [systemAppearance, setSystemAppearance] = useState<Appearance>("light");
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);
  const [adminState, setAdminState] = useState<AdminState>("loading");
  const managedRef = useRef(managedThemeSettings);
  managedRef.current = managedThemeSettings;
  const rawThemeSettingsRef = useRef<Record<string, unknown>>({});

  // Track OS color scheme for appearance="system"
  useEffect(() => {
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setSystemAppearance(mql.matches ? "dark" : "light");
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);

  // Hydrate local user overrides
  useEffect(() => {
    setLocalThemeOverrides(sanitizeLocalOverrides(readJsonStorage(THEME_OVERRIDES_STORAGE_KEY)));
    setLocalStatusCardsOverrides(sanitizeModuleOverrides(readJsonStorage(STATUS_CARDS_STORAGE_KEY)));
    const storedView = pickEnum(readJsonStorage(NODE_VIEW_STORAGE_KEY), NODE_VIEW_MODES);
    if (storedView) setLocalNodeViewOverride(storedView);

    const storedAppearanceRaw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    const storedAppearance = pickEnum(storedAppearanceRaw, APPEARANCE_PREFERENCES);
    if (storedAppearance) setLocalAppearanceOverride(storedAppearance);

    const explicitLang = detectExplicitLanguage();
    if (explicitLang) setLocalLanguageOverride(explicitLang);
  }, []);

  const themeConfig = useMemo<ThemeConfig>(
    () => ({
      ...DEFAULT_THEME_CONFIG,
      ...managedThemeSettings,
      ...localThemeOverrides,
    }),
    [localThemeOverrides, managedThemeSettings]
  );

  const statusCardsVisibility = useMemo<StatusCardsVisibility>(
    () => ({
      ...DEFAULT_STATUS_CARDS_VISIBILITY,
      ...(managedThemeSettings.statusCardsVisibility || {}),
      ...localStatusCardsOverrides,
    }),
    [localStatusCardsOverrides, managedThemeSettings.statusCardsVisibility]
  );

  const rawGuestDisplay = useMemo<GuestDisplaySettings>(
    () => ({
      ...DEFAULT_GUEST_DISPLAY_SETTINGS,
      ...(managedThemeSettings.guestDisplay || {}),
    }),
    [managedThemeSettings.guestDisplay]
  );

  const isLoggedIn = adminState === "yes";

  // Admins always see price, expiration, and node IP; guest toggles only restrict guests.
  const guestDisplay = useMemo<GuestDisplaySettings>(
    () =>
      isLoggedIn
        ? { showPrice: true, showExpiredAt: true, showNodeIp: true }
        : rawGuestDisplay,
    [isLoggedIn, rawGuestDisplay]
  );

  const nodeViewMode =
    localNodeViewOverride || managedThemeSettings.nodeViewMode || DEFAULT_NODE_VIEW_MODE;
  const appearancePreference: AppearancePreference =
    localAppearanceOverride || managedThemeSettings.appearance || DEFAULT_APPEARANCE;
  const appearance: Appearance =
    appearancePreference === "system" ? systemAppearance : appearancePreference;

  const language = useMemo(() => {
    if (localLanguageOverride) return localLanguageOverride;
    if (managedThemeSettings.language === "auto") return detectBrowserLanguage();
    if (managedThemeSettings.language) return managedThemeSettings.language;
    return DEFAULT_LANGUAGE;
  }, [localLanguageOverride, managedThemeSettings.language]);

  const persistManagedSettings = useCallback(async (patch: ManagedThemeSettings): Promise<boolean> => {
    const merged = deepMergeSettings(managedRef.current, patch);
    setManagedThemeSettings(merged);
    try {
      const payload = { ...rawThemeSettingsRef.current, ...flattenForApi(merged) };
      rawThemeSettingsRef.current = payload;
      await updateSettings({ theme_settings: payload });
      writeStringStorage(LOCAL_OVERRIDE_BASE_SIGNATURE_KEY, JSON.stringify(merged));
      return true;
    } catch (error) {
      console.error("Failed to persist theme settings:", error);
      return false;
    }
  }, []);

  // Local visitor/preview preferences — never silently overwrite site-wide Komari defaults.
  const setShowRamDiskTotal = useCallback((show: boolean) => {
    setLocalThemeOverrides((prev) => {
      const next = { ...prev, showRamDiskTotal: show };
      writeJsonStorage(THEME_OVERRIDES_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setShowVisitorBubble = useCallback((show: boolean) => {
    setLocalThemeOverrides((prev) => {
      const next = { ...prev, showVisitorBubble: show };
      writeJsonStorage(THEME_OVERRIDES_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setStatusCardVisibility = useCallback(
    (key: keyof StatusCardsVisibility, checked: boolean) => {
      setLocalStatusCardsOverrides((prev) => {
        const next = { ...prev, [key]: checked };
        writeJsonStorage(STATUS_CARDS_STORAGE_KEY, next);
        return next;
      });
    },
    []
  );

  const setNodeViewModeValue = useCallback((value: NodeViewMode) => {
    setLocalNodeViewOverride(value);
    writeJsonStorage(NODE_VIEW_STORAGE_KEY, value);
  }, []);

  const setAppearanceValue = useCallback((value: AppearancePreference) => {
    setLocalAppearanceOverride(value);
    writeStringStorage(APPEARANCE_STORAGE_KEY, value);
  }, []);

  const setLanguageValue = useCallback((value: string) => {
    const nextLanguage = normalizeLanguage(value);
    if (!nextLanguage) return;

    setLocalLanguageOverride(nextLanguage);
    writeStringStorage(LANGUAGE_STORAGE_KEY, nextLanguage);
    writeStringStorage("i18nextLng", nextLanguage);
    void i18n.changeLanguage(nextLanguage);
    if (typeof document !== "undefined") {
      document.documentElement.lang = nextLanguage.replace("_", "-");
    }
  }, []);

  // Admin-only guest display toggles persist directly to Komari backend.
  const setGuestDisplay = useCallback(
    (key: keyof GuestDisplaySettings, checked: boolean) => {
      if (adminState !== "yes") return;
      void persistManagedSettings({ guestDisplay: { [key]: checked } });
    },
    [adminState, persistManagedSettings]
  );

  // Explicit admin action to push current local preview choices as site-wide Komari defaults.
  const saveCurrentAsSiteDefault = useCallback(async (): Promise<boolean> => {
    if (adminState !== "yes") return false;
    const patch: ManagedThemeSettings = {
      appearance: appearancePreference,
      language,
      nodeViewMode,
      showRamDiskTotal: themeConfig.showRamDiskTotal,
      showVisitorBubble: themeConfig.showVisitorBubble,
      statusCardsVisibility,
    };
    const ok = await persistManagedSettings(patch);
    if (ok) {
      clearAllLocalOverrides();
      setLocalThemeOverrides({});
      setLocalStatusCardsOverrides({});
      setLocalNodeViewOverride(undefined);
      setLocalAppearanceOverride(undefined);
      setLocalLanguageOverride(undefined);
    }
    return ok;
  }, [
    adminState,
    appearancePreference,
    language,
    nodeViewMode,
    persistManagedSettings,
    statusCardsVisibility,
    themeConfig.showRamDiskTotal,
    themeConfig.showVisitorBubble,
  ]);

  useEffect(() => {
    let mounted = true;
    fetch("/api/public")
      .then((res) => (res.ok ? res.json() : null))
      .then((resp) => {
        if (!mounted) return;
        rawThemeSettingsRef.current = isRecord(resp?.data?.theme_settings)
          ? { ...resp.data.theme_settings }
          : {};
        const parsed = parseThemeSettings(resp?.data?.theme_settings);
        const signature = JSON.stringify(parsed);
        const prevSignature = window.localStorage.getItem(LOCAL_OVERRIDE_BASE_SIGNATURE_KEY);

        // If admin updated managed theme_settings in Komari backend, clear stale local overrides
        // so the newly saved site-wide defaults apply right away.
        if (prevSignature && prevSignature !== signature) {
          clearAllLocalOverrides();
          setLocalThemeOverrides({});
          setLocalStatusCardsOverrides({});
          setLocalNodeViewOverride(undefined);
          setLocalAppearanceOverride(undefined);
          setLocalLanguageOverride(undefined);
        }
        writeStringStorage(LOCAL_OVERRIDE_BASE_SIGNATURE_KEY, signature);

        setManagedThemeSettings(parsed);
        setIsThemeLoaded(true);
      })
      .catch(() => {
        if (!mounted) return;
        setManagedThemeSettings({});
        setIsThemeLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted) setAdminState(data?.logged_in ? "yes" : "no");
      })
      .catch(() => {
        if (mounted) setAdminState("no");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const appearanceKnown = Boolean(localAppearanceOverride) || isThemeLoaded;

  useEffect(() => {
    if (!appearanceKnown) return;
    setNextTheme(appearancePreference);
  }, [appearanceKnown, appearancePreference, setNextTheme]);

  useEffect(() => {
    if (!isThemeLoaded && !localLanguageOverride) return;
    const nextLanguage = normalizeLanguage(language) || DEFAULT_LANGUAGE;
    if (i18n.language !== nextLanguage) void i18n.changeLanguage(nextLanguage);
    if (typeof document !== "undefined") {
      document.documentElement.lang = nextLanguage.replace("_", "-");
    }
  }, [isThemeLoaded, language, localLanguageOverride]);

  const value = useMemo<ThemeContextType>(
    () => ({
      themeConfig,
      managedThemeSettings,
      isThemeSettingsAdmin: adminState === "yes",
      isThemeLoaded,
      isLoggedIn,
      statusCardsVisibility,
      guestDisplay,
      rawGuestDisplay,
      nodeViewMode,
      appearance,
      appearancePreference,
      language,
      setShowRamDiskTotal,
      setShowVisitorBubble,
      setStatusCardVisibility,
      setGuestDisplay,
      setNodeViewMode: setNodeViewModeValue,
      setAppearance: setAppearanceValue,
      setLanguage: setLanguageValue,
      saveCurrentAsSiteDefault,
    }),
    [
      appearance,
      appearancePreference,
      adminState,
      guestDisplay,
      isLoggedIn,
      isThemeLoaded,
      language,
      managedThemeSettings,
      nodeViewMode,
      rawGuestDisplay,
      saveCurrentAsSiteDefault,
      setAppearanceValue,
      setGuestDisplay,
      setLanguageValue,
      setNodeViewModeValue,
      setShowRamDiskTotal,
      setShowVisitorBubble,
      setStatusCardVisibility,
      statusCardsVisibility,
      themeConfig,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
};

"use client";

import { useEffect, useState } from "react";
import { useTheme, type WallpaperIntensity } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

const DEFAULT_WALLPAPER = "/assets/aperture-backdrop.jpg";

const INTENSITY_STYLES: Record<
  Exclude<WallpaperIntensity, "off">,
  {
    imgClass: string;
    lightVeil: string;
    darkVeil: string;
  }
> = {
  subtle: {
    imgClass:
      "opacity-[0.18] brightness-110 contrast-[1.02] saturate-[1.08] dark:opacity-[0.14] dark:brightness-100 dark:contrast-100 dark:saturate-100",
    lightVeil:
      "linear-gradient(180deg, rgb(245 245 247 / 0.68) 0%, rgb(245 245 247 / 0.52) 48%, rgb(245 245 247 / 0.74) 100%)",
    darkVeil:
      "linear-gradient(180deg, rgb(17 17 19 / 0.66) 0%, rgb(17 17 19 / 0.84) 50%, rgb(17 17 19 / 0.95) 100%)",
  },
  balanced: {
    imgClass:
      "opacity-[0.34] brightness-110 contrast-[1.04] saturate-[1.15] dark:opacity-[0.26] dark:brightness-100 dark:contrast-100 dark:saturate-100",
    lightVeil:
      "linear-gradient(180deg, rgb(245 245 247 / 0.56) 0%, rgb(245 245 247 / 0.34) 48%, rgb(245 245 247 / 0.62) 100%)",
    darkVeil:
      "linear-gradient(180deg, rgb(17 17 19 / 0.56) 0%, rgb(17 17 19 / 0.78) 50%, rgb(17 17 19 / 0.92) 100%)",
  },
  vivid: {
    imgClass:
      "opacity-[0.48] brightness-[1.08] contrast-[1.06] saturate-[1.2] dark:opacity-[0.38] dark:brightness-100 dark:contrast-[1.04] dark:saturate-[1.1]",
    lightVeil:
      "linear-gradient(180deg, rgb(245 245 247 / 0.42) 0%, rgb(245 245 247 / 0.2) 48%, rgb(245 245 247 / 0.48) 100%)",
    darkVeil:
      "linear-gradient(180deg, rgb(17 17 19 / 0.4) 0%, rgb(17 17 19 / 0.64) 50%, rgb(17 17 19 / 0.86) 100%)",
  },
};

/**
 * Real-DOM spatial backdrop so Liquid Glass's DOM snapshot engine can refract
 * the optical wallpaper and ambient teal / Apple gallery light blooms
 * (CSS ::before / ::after pseudo-elements are invisible to dom-snapshot).
 */
export function SpatialBackdrop() {
  const { themeConfig } = useTheme();
  const desiredSrc = themeConfig.customWallpaper || DEFAULT_WALLPAPER;
  const [imgSrc, setImgSrc] = useState(desiredSrc);

  useEffect(() => {
    setImgSrc(desiredSrc);
  }, [desiredSrc]);

  const intensity = themeConfig.wallpaperIntensity || "balanced";
  const preset = intensity === "off" ? null : INTENSITY_STYLES[intensity];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-20 overflow-hidden select-none bg-background"
    >
      {/* Real <img> layer for Liquid Glass refraction */}
      {preset ? (
        <img
          src={imgSrc}
          alt=""
          decoding="async"
          onError={() => {
            if (imgSrc !== DEFAULT_WALLPAPER) setImgSrc(DEFAULT_WALLPAPER);
          }}
          className={cn(
            "h-full w-full object-cover object-center transition-opacity duration-500",
            preset.imgClass
          )}
        />
      ) : null}

      {/* Light mode: Apple spatial gallery diffusion */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background: [
            "radial-gradient(ellipse 68% 46% at 20% 8%, rgb(0 181 173 / 0.14), transparent 62%)",
            "radial-gradient(ellipse 56% 44% at 84% 12%, rgb(135 182 232 / 0.14), transparent 60%)",
            preset
              ? preset.lightVeil
              : "linear-gradient(180deg, rgb(245 245 247 / 0.85) 0%, rgb(245 245 247 / 0.96) 100%)",
          ].join(", "),
        }}
      />

      {/* Dark mode: Raycast deep charcoal #111113 + restrained teal ambient glow */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background: [
            "radial-gradient(ellipse 72% 46% at 50% -4%, rgb(39 244 210 / 0.16), transparent 58%)",
            "radial-gradient(ellipse 52% 44% at 14% 28%, rgb(0 161 155 / 0.11), transparent 62%)",
            "radial-gradient(ellipse 50% 42% at 88% 82%, rgb(39 244 210 / 0.08), transparent 64%)",
            preset
              ? preset.darkVeil
              : "linear-gradient(180deg, rgb(17 17 19 / 0.92) 0%, rgb(17 17 19 / 0.98) 100%)",
          ].join(", "),
        }}
      />

      {/* Subtle architectural hairline grid */}
      <div
        className="absolute inset-0 opacity-60 dark:opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(var(--amg-grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--amg-grid-line) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 45%, transparent 85%)",
          WebkitMaskImage:
            "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 45%, transparent 85%)",
        }}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import type { NodeBasicInfo } from "@/contexts/NodeListContext";
import type { LiveData } from "@/types/LiveData";
import { formatBytes } from "@/utils/unitHelper";
import { formatUptime, pct, toneClass, usageTone } from "@/lib/statusTone";
import { StatusMeter } from "@/components/race/StatusMeter";
import { formatSpeed } from "@/components/race/OverviewModules";
import SpaLink from "@/components/SpaLink";
import Flag from "@/components/Flag";
import { useTheme, type NodeViewMode } from "@/contexts/ThemeContext";
import { LayoutGrid, LayoutPanelLeft, List, Search, X } from "lucide-react";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { useTranslation } from "react-i18next";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useViewportTier } from "@/hooks/use-mobile";
import { getRegionDisplayName } from "@/utils/regionHelper";
import {
  getTrafficQuotaPercent,
  getTrafficUsed,
  hasTrafficLimit,
} from "@/utils/trafficQuota";
import { NodeBillingMeta } from "@/components/race/NodeBillingMeta";
import { TrafficQuota } from "@/components/race/TrafficQuota";
import { cn } from "@/lib/utils";

function localizeGroupLabel(
  group: string,
  t: (key: string, options?: { defaultValue?: string }) => string
) {
  const key = group.trim().replace(/\s+/g, "_");
  return t(`raceControl.groups.${key}`, { defaultValue: group });
}

/* ============================================================================
   VIEW 1: TIMING TOWER (Raycast Command List on Desktop + Dual-Row on Tablet/Mobile)
   ============================================================================ */
function TimingTower({
  nodes,
  liveData,
}: {
  nodes: NodeBasicInfo[];
  liveData: LiveData;
}) {
  const { t, i18n } = useTranslation();
  const { guestDisplay } = useTheme();
  const onlineSet = new Set(liveData.online);
  const regionLang = i18n.language?.toLowerCase().startsWith("zh") ? "zh" : "en";

  return (
    <div className="rc-panel overflow-hidden">
      {/* Desktop table header (>= 1024px) */}
      <div className="rc-tower-head hidden lg:grid">
        <span>{t("raceControl.pos")}</span>
        <span>{t("raceControl.driverNode")}</span>
        <span>{t("raceControl.cpu")}</span>
        <span>{t("raceControl.ram")}</span>
        <span>{t("raceControl.disk")}</span>
        <span>{t("raceControl.network")}</span>
        <span>{t("nodeCard.price", { defaultValue: "Price" })}</span>
        <span>{t("nodeCard.expiredAt", { defaultValue: "Expires" })}</span>
        <span className="text-right">{t("raceControl.uptime")}</span>
      </div>

      {nodes.map((node, index) => {
        const online = onlineSet.has(node.uuid);
        const rec = liveData.data[node.uuid];
        const cpu = rec?.cpu.usage ?? 0;
        const ram = rec ? pct(rec.ram.used, node.mem_total) : 0;
        const disk = rec ? pct(rec.disk.used, node.disk_total) : 0;
        const place = node.group
          ? localizeGroupLabel(node.group, t)
          : node.region
            ? getRegionDisplayName(node.region, regionLang)
            : t("raceControl.unknown");
        const quotaPct = hasTrafficLimit(node.traffic_limit)
          ? getTrafficQuotaPercent(
              rec
                ? getTrafficUsed(
                    rec.network.totalUp,
                    rec.network.totalDown,
                    node.traffic_limit_type
                  )
                : 0,
              node.traffic_limit
            )
          : null;
        const hasBillingInline =
          (guestDisplay.showPrice && Number.isFinite(node.price) && node.price !== 0) ||
          (guestDisplay.showExpiredAt && Boolean(node.expired_at?.trim()));

        return (
          <SpaLink
            key={node.uuid}
            href={`/instance/${node.uuid}`}
            className="block no-underline text-inherit border-b border-[color-mix(in_oklab,var(--amg-glass-border)_70%,transparent)] last:border-b-0"
            data-offline={!online || undefined}
          >
            {/* Desktop single-row grid (>= 1024px) */}
            <div className="rc-tower-row hidden lg:grid border-b-0" data-offline={!online || undefined}>
              <span className="rc-mono text-xs font-semibold text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex items-center gap-2.5">
                <span className="rc-live-dot" data-offline={!online || undefined} />
                <Flag flag={node.region} />
                <div className="min-w-0">
                  <div className="font-semibold truncate text-sm text-foreground">{node.name}</div>
                  <div className="text-[11px] text-muted-foreground truncate">{place}</div>
                </div>
              </div>
              <StatusMeter value={cpu} showValue />
              <StatusMeter value={ram} showValue />
              <StatusMeter value={disk} showValue />
              <div className="rc-mono text-xs min-w-0">
                <div className="truncate">↑ {formatSpeed(rec?.network.up ?? 0)}</div>
                <div className="text-muted-foreground truncate">
                  ↓ {formatSpeed(rec?.network.down ?? 0)}
                </div>
                <TrafficQuota node={node} rec={rec} variant="inline" className="mt-1" />
              </div>
              <NodeBillingMeta node={node} layout="cells" />
              <div className="rc-mono text-xs text-right text-muted-foreground">
                {formatUptime(rec?.uptime ?? 0)}
              </div>
            </div>

            {/* Tablet & Mobile compact card-row (< 1024px) */}
            <div
              className="flex flex-col gap-2 px-3.5 py-3 sm:px-4 sm:py-3.5 transition-colors active:bg-[var(--amg-focus-row)] lg:hidden"
              style={{ opacity: online ? 1 : 0.68 }}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="rc-mono text-[11px] font-semibold text-muted-foreground w-4 sm:w-5 shrink-0">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="rc-live-dot" data-offline={!online || undefined} />
                  <Flag flag={node.region} />
                  <div className="min-w-0">
                    <div className="font-semibold truncate text-[13.5px] sm:text-sm text-foreground leading-snug">
                      {node.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate leading-tight">
                      {place}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 rc-mono text-[11px]">
                  <span
                    className={cn(
                      "rounded-full bg-[var(--amg-subtle-surface)] px-2 py-0.5 font-semibold",
                      toneClass(usageTone(cpu))
                    )}
                  >
                    C {Math.round(cpu)}%
                  </span>
                  <span
                    className={cn(
                      "rounded-full bg-[var(--amg-subtle-surface)] px-2 py-0.5 font-semibold",
                      toneClass(usageTone(ram))
                    )}
                  >
                    M {Math.round(ram)}%
                  </span>
                  <span
                    className={cn(
                      "hidden sm:inline rounded-full bg-[var(--amg-subtle-surface)] px-2 py-0.5 font-semibold",
                      toneClass(usageTone(disk))
                    )}
                  >
                    D {Math.round(disk)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pl-6 sm:pl-7 rc-mono text-[11px] text-muted-foreground">
                <span className="text-foreground/90 truncate min-w-0">
                  ↑ {formatSpeed(rec?.network.up ?? 0)}
                  <span className="mx-1.5 opacity-35">·</span>
                  ↓ {formatSpeed(rec?.network.down ?? 0)}
                </span>
                <span className="shrink-0">{formatUptime(rec?.uptime ?? 0)}</span>
              </div>

              <div
                className={cn(
                  "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pl-6 sm:pl-7 rc-mono text-[11px] text-muted-foreground",
                  quotaPct === null && !hasBillingInline && "sm:hidden"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="sm:hidden shrink-0">
                    {t("raceControl.disk")} {Math.round(disk)}%
                  </span>
                  {quotaPct !== null ? (
                    <span
                      className={cn(
                        "rounded-full bg-[var(--amg-subtle-surface)] px-1.5 py-0.5 text-[10px] font-medium shrink-0",
                        toneClass(usageTone(quotaPct))
                      )}
                    >
                      {t("raceControl.traffic")} {Math.round(quotaPct)}%
                    </span>
                  ) : null}
                </div>
                <NodeBillingMeta node={node} layout="inline" />
              </div>
            </div>
          </SpaLink>
        );
      })}
    </div>
  );
}

/* ============================================================================
   VIEW 2: COMPACT CARDS (Telemetry Grid)
   ============================================================================ */
function TelemetryCards({
  nodes,
  liveData,
}: {
  nodes: NodeBasicInfo[];
  liveData: LiveData;
}) {
  const { t } = useTranslation();
  const onlineSet = new Set(liveData.online);

  return (
    <div className="rc-card-grid">
      {nodes.map((node, index) => {
        const online = onlineSet.has(node.uuid);
        const rec = liveData.data[node.uuid];
        const cpu = rec?.cpu.usage ?? 0;
        const ram = rec ? pct(rec.ram.used, node.mem_total) : 0;
        const disk = rec ? pct(rec.disk.used, node.disk_total) : 0;

        return (
          <SpaLink
            key={node.uuid}
            href={`/instance/${node.uuid}`}
            className="rc-panel rc-panel--lite rc-panel--interactive p-4 no-underline text-inherit flex flex-col justify-between gap-3"
            data-offline={!online || undefined}
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex items-center gap-2">
                <span className="rc-mono text-[11px] font-semibold text-[var(--amg-teal)]">
                  #{String(index + 1).padStart(2, "0")}
                </span>
                <Flag flag={node.region} />
                <div className="min-w-0">
                  <div className="font-semibold truncate text-sm text-foreground">{node.name}</div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {node.cpu_name || t("raceControl.unknown")}
                  </div>
                </div>
              </div>
              <span className="rc-live-dot mt-1.5" data-offline={!online || undefined} />
            </div>

            <div className="space-y-2.5">
              <StatusMeter label={t("raceControl.cpu")} value={cpu} />
              <StatusMeter label={t("raceControl.ram")} value={ram} />
              <StatusMeter label={t("raceControl.disk")} value={disk} />
              <TrafficQuota node={node} rec={rec} variant="compact" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-1.5 rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-1.5 rc-mono text-[11px] text-muted-foreground">
                <span className="text-foreground truncate min-w-0">↑ {formatSpeed(rec?.network.up ?? 0)}</span>
                <span className="truncate min-w-0">↓ {formatSpeed(rec?.network.down ?? 0)}</span>
                <span className="shrink-0">{formatUptime(rec?.uptime ?? 0)}</span>
              </div>
              <NodeBillingMeta node={node} layout="row" />
            </div>
          </SpaLink>
        );
      })}
    </div>
  );
}

/* ============================================================================
   VIEW 3: LARGE CARDS (Dossier Bento Showcase — 2 cols Tablet/Desktop, 3 cols 2xl)
   ============================================================================ */
const RING_RADIUS = 27;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function RingGauge({ label, value, detail }: { label: string; value: number; detail?: string }) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className="rc-ring" data-tone={usageTone(clamped)}>
      <div className="rc-ring__dial">
        <svg viewBox="0 0 66 66" aria-hidden="true">
          <circle className="rc-ring__track" cx="33" cy="33" r={RING_RADIUS} />
          <circle
            className="rc-ring__value"
            cx="33"
            cy="33"
            r={RING_RADIUS}
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - clamped / 100)}
          />
        </svg>
        <span className="rc-ring__pct rc-mono">
          {Math.round(clamped)}
          <small>%</small>
        </span>
      </div>
      <span className="rc-ring__label">{label}</span>
      <span className="rc-ring__detail rc-mono">{detail ?? "—"}</span>
    </div>
  );
}

function DossierCards({
  nodes,
  liveData,
}: {
  nodes: NodeBasicInfo[];
  liveData: LiveData;
}) {
  const { t, i18n } = useTranslation();
  const { themeConfig } = useTheme();
  const onlineSet = new Set(liveData.online);
  const regionLang = i18n.language?.toLowerCase().startsWith("zh") ? "zh" : "en";

  return (
    <div className="rc-dossier-grid">
      {nodes.map((node, index) => {
        const online = onlineSet.has(node.uuid);
        const rec = liveData.data[node.uuid];
        const cpu = rec?.cpu.usage ?? 0;
        const ram = rec ? pct(rec.ram.used, node.mem_total) : 0;
        const disk = rec ? pct(rec.disk.used, node.disk_total) : 0;
        const place = node.group
          ? localizeGroupLabel(node.group, t)
          : node.region
            ? getRegionDisplayName(node.region, regionLang)
            : t("raceControl.unknown");
        const specs = [node.os, node.arch, node.virtualization].filter(Boolean).join(" · ");
        const load = rec?.load;

        return (
          <SpaLink
            key={node.uuid}
            href={`/instance/${node.uuid}`}
            className="rc-panel rc-panel--lite rc-panel--interactive rc-dossier no-underline text-inherit"
            data-offline={!online || undefined}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-[var(--amg-subtle-surface)] rc-mono text-xs font-bold text-[var(--amg-teal)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Flag flag={node.region} />
                    <span className="font-semibold text-[15px] tracking-tight text-foreground truncate">
                      {node.name}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground truncate">
                    {place}
                    {specs ? ` · ${specs}` : ""}
                  </div>
                </div>
              </div>

              <span
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                  online
                    ? "bg-[var(--amg-ok)]/14 text-[var(--amg-ok)]"
                    : "bg-[var(--amg-crit)]/14 text-[var(--amg-crit)]"
                )}
              >
                <span className="rc-live-dot" data-offline={!online || undefined} />
                {online ? t("raceControl.statusLive") : t("raceControl.statusOffline")}
              </span>
            </div>

            {/* 3 Ring Gauges */}
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[var(--amg-subtle-surface)] px-2 py-3.5">
              <RingGauge
                label={t("raceControl.cpu")}
                value={cpu}
                detail={node.cpu_cores ? t("raceControl.cores", { count: node.cpu_cores }) : undefined}
              />
              <RingGauge
                label={t("raceControl.ram")}
                value={ram}
                detail={
                  themeConfig.showRamDiskTotal && rec
                    ? `${formatBytes(rec.ram.used)} / ${formatBytes(node.mem_total)}`
                    : rec
                      ? formatBytes(rec.ram.used)
                      : undefined
                }
              />
              <RingGauge
                label={t("raceControl.disk")}
                value={disk}
                detail={
                  themeConfig.showRamDiskTotal && rec
                    ? `${formatBytes(rec.disk.used)} / ${formatBytes(node.disk_total)}`
                    : rec
                      ? formatBytes(rec.disk.used)
                      : undefined
                }
              />
            </div>

            <TrafficQuota node={node} rec={rec} variant="large" />

            {/* Telemetry Bento cells (clean rounded tiles, no one-sided bars) */}
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-2 m-0">
              <div className="rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 min-w-0">
                <dt className="text-[11px] text-muted-foreground">↑ {t("raceControl.uplink")}</dt>
                <dd className="mt-0.5 rc-mono text-xs font-semibold text-foreground truncate">
                  {formatSpeed(rec?.network.up ?? 0)}
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 min-w-0">
                <dt className="text-[11px] text-muted-foreground">↓ {t("raceControl.downlink")}</dt>
                <dd className="mt-0.5 rc-mono text-xs font-semibold text-foreground truncate">
                  {formatSpeed(rec?.network.down ?? 0)}
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 min-w-0">
                <dt className="text-[11px] text-muted-foreground">{t("raceControl.uptime")}</dt>
                <dd className="mt-0.5 rc-mono text-xs font-semibold text-foreground truncate">
                  {formatUptime(rec?.uptime ?? 0)}
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 min-w-0">
                <dt className="text-[11px] text-muted-foreground">{t("raceControl.load")}</dt>
                <dd className="mt-0.5 rc-mono text-xs font-semibold text-foreground truncate">
                  {load ? `${load.load1.toFixed(2)} · ${load.load5.toFixed(2)}` : "—"}
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 min-w-0">
                <dt className="text-[11px] text-muted-foreground">{t("raceControl.connections")}</dt>
                <dd className="mt-0.5 rc-mono text-xs font-semibold text-foreground truncate">
                  {rec ? `${rec.connections.tcp} / ${rec.connections.udp}` : "—"}
                </dd>
              </div>
              <div className="rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 min-w-0">
                <dt className="text-[11px] text-muted-foreground">{t("raceControl.processes")}</dt>
                <dd className="mt-0.5 rc-mono text-xs font-semibold text-foreground truncate">
                  {rec?.process ?? "—"}
                </dd>
              </div>
            </dl>

            <NodeBillingMeta node={node} layout="row" />

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[color-mix(in_oklab,var(--amg-glass-border)_70%,transparent)] text-[11px] text-muted-foreground">
              <span className="truncate">{node.cpu_name || t("raceControl.unknown")}</span>
            </div>
          </SpaLink>
        );
      })}
    </div>
  );
}

/* ============================================================================
   MAIN FLEET CONTAINER + LIQUID GLASS COMMAND BAR
   ============================================================================ */
export default function NodeFleet({
  nodes,
  liveData,
  selectedRegion,
  onClearRegion,
}: {
  nodes: NodeBasicInfo[];
  liveData: LiveData;
  selectedRegion?: string | null;
  onClearRegion?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { nodeViewMode, setNodeViewMode, managedThemeSettings } = useTheme();
  const viewportTier = useViewportTier();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGroup, setSelectedGroup] = useLocalStorage<string>("nodeSelectedGroup", "all");
  const regionLang = i18n.language?.toLowerCase().startsWith("zh") ? "zh" : "en";

  const resolvedMode: Exclude<NodeViewMode, "auto"> = useMemo(() => {
    if (nodeViewMode === "auto") {
      if (viewportTier === "mobile") return "table";
      if (viewportTier === "tablet") return "grid";
      return "large";
    }
    return nodeViewMode;
  }, [nodeViewMode, viewportTier]);

  const groups = useMemo(() => {
    const set = new Set<string>();
    nodes.forEach((n) => {
      if (n.group?.trim()) set.add(n.group);
    });
    return Array.from(set).sort();
  }, [nodes]);

  const filtered = useMemo(() => {
    let list = [...nodes];
    if (selectedGroup !== "all") {
      list = list.filter((n) => n.group === selectedGroup);
    }
    if (selectedRegion) {
      list = list.filter((n) => (n.region || "??") === selectedRegion);
    }
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      list = list.filter((n) =>
        [n.name, n.region, n.group, n.os, n.cpu_name, n.tags, n.ipv4, n.ipv6]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(term))
      );
    }

    const onlineSet = new Set(liveData.online ?? []);
    const offlinePos = managedThemeSettings.offlineServerPosition || "Last";
    list.sort((a, b) => {
      const aOnline = onlineSet.has(a.uuid);
      const bOnline = onlineSet.has(b.uuid);
      if (offlinePos === "First") {
        if (!aOnline && bOnline) return -1;
        if (aOnline && !bOnline) return 1;
      } else if (offlinePos !== "Keep") {
        if (aOnline && !bOnline) return -1;
        if (!aOnline && bOnline) return 1;
      }
      return (a.weight || 0) - (b.weight || 0);
    });
    return list;
  }, [
    nodes,
    searchTerm,
    selectedGroup,
    selectedRegion,
    liveData.online,
    managedThemeSettings.offlineServerPosition,
  ]);

  const regionLabel = selectedRegion
    ? selectedRegion === "??"
      ? t("mapView.regionUnknown", { defaultValue: t("raceControl.unknown") })
      : getRegionDisplayName(selectedRegion, regionLang)
    : null;

  return (
    <section className="space-y-4">
      {/* Unified 40px Liquid Glass Command Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <GlassInput
            size="md"
            value={searchTerm}
            onValueChange={setSearchTerm}
            placeholder={t("raceControl.searchPlaceholder")}
            clearLabel={t("common.close", { defaultValue: "Clear" })}
            start={<Search className="size-4 opacity-60" />}
            className="w-full md:max-w-sm"
            aria-label={t("raceControl.searchPlaceholder")}
          />

          {selectedRegion && regionLabel ? (
            <GlassButton
              size="md"
              material="tinted"
              className="bg-[var(--amg-petronas)] text-white gap-1.5 px-3.5"
              onClick={onClearRegion}
            >
              <Flag flag={selectedRegion === "??" ? "UN" : selectedRegion} />
              <span className="truncate max-w-24">{regionLabel}</span>
              <X className="size-3.5" />
            </GlassButton>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="rc-mono text-xs text-muted-foreground hidden sm:inline">
            {filtered.length}/{nodes.length}
          </span>
          <GlassTabs<Exclude<NodeViewMode, "auto">>
            aria-label={t("raceControl.nodeView")}
            size="md"
            value={resolvedMode}
            onValueChange={(next) => setNodeViewMode(next)}
            highlightClassName="bg-white dark:bg-[#2E2E38]"
            className="w-full sm:w-auto justify-between sm:justify-start"
            options={[
              {
                value: "large",
                label: t("raceControl.viewLarge"),
                icon: <LayoutPanelLeft className="size-3.5" />,
              },
              {
                value: "grid",
                label: t("raceControl.viewCompact"),
                icon: <LayoutGrid className="size-3.5" />,
              },
              {
                value: "table",
                label: t("raceControl.viewList"),
                icon: <List className="size-3.5" />,
              },
            ]}
          />
        </div>
      </div>

      {/* Group filter pills (horizontally scrollable on mobile, wrapping on desktop, >= 8px gap) */}
      {groups.length > 0 ? (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          <GlassButton
            size="sm"
            material={selectedGroup === "all" ? "tinted" : "clear"}
            tint={0.35}
            className={
              selectedGroup === "all"
                ? "bg-[var(--amg-petronas)] text-white"
                : undefined
            }
            onClick={() => setSelectedGroup("all")}
          >
            {t("raceControl.allGroups")}
          </GlassButton>
          {groups.map((group) => {
            const active = selectedGroup === group;
            return (
              <GlassButton
                key={group}
                size="sm"
                material={active ? "tinted" : "clear"}
                tint={0.35}
                className={active ? "bg-[var(--amg-petronas)] text-white" : undefined}
                onClick={() => setSelectedGroup(group)}
              >
                {localizeGroupLabel(group, t)}
              </GlassButton>
            );
          })}
        </div>
      ) : null}

      {/* Fleet Display */}
      {filtered.length === 0 ? (
        <div className="rc-panel rc-view-enter p-10 text-center text-sm text-muted-foreground">
          {t("raceControl.noNodes")}
        </div>
      ) : (
        <div key={resolvedMode} className="rc-view-enter">
          {resolvedMode === "table" ? (
            <TimingTower nodes={filtered} liveData={liveData} />
          ) : resolvedMode === "large" ? (
            <DossierCards nodes={filtered} liveData={liveData} />
          ) : (
            <TelemetryCards nodes={filtered} liveData={liveData} />
          )}
        </div>
      )}
    </section>
  );
}

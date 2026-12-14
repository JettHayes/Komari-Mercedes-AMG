"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { NodeBasicInfo } from "@/contexts/NodeListContext";
import type { LiveData } from "@/types/LiveData";
import { formatBytes } from "@/utils/unitHelper";
import { getTrafficUsed, hasTrafficLimit } from "@/utils/trafficQuota";
import { expiryTone, formatUptime, pct, toneClass, usageTone } from "@/lib/statusTone";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Cpu,
  Globe2,
  HardDrive,
  MemoryStick,
  WifiOff,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import Flag from "@/components/Flag";
import { getRegionDisplayName } from "@/utils/regionHelper";
import { cn } from "@/lib/utils";

function formatSpeed(bytes: number): string {
  if (!bytes) return "0 B/s";
  const units = ["B/s", "KB/s", "MB/s", "GB/s", "TB/s"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const size = bytes / 1024 ** i;
  return `${size >= 100 ? size.toFixed(0) : size.toFixed(1)} ${units[i]}`;
}

export function FleetKpiBar({
  nodes,
  liveData,
  compact = false,
}: {
  nodes: NodeBasicInfo[];
  liveData: LiveData;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const stats = useMemo(() => {
    const onlineSet = new Set(liveData.online);
    let cpu = 0;
    let ram = 0;
    let up = 0;
    let down = 0;
    let totalUp = 0;
    let totalDown = 0;
    let quotaUsed = 0;
    let quotaLimit = 0;
    let counted = 0;

    for (const node of nodes) {
      const rec = liveData.data[node.uuid];
      if (rec) {
        totalUp += Math.max(0, rec.network.totalUp || 0);
        totalDown += Math.max(0, rec.network.totalDown || 0);
      }
      if (hasTrafficLimit(node.traffic_limit)) {
        quotaLimit += node.traffic_limit;
        if (rec) {
          quotaUsed += getTrafficUsed(
            rec.network.totalUp,
            rec.network.totalDown,
            node.traffic_limit_type
          );
        }
      }
      if (!onlineSet.has(node.uuid) || !rec) continue;
      counted += 1;
      cpu += rec.cpu.usage;
      ram += pct(rec.ram.used, node.mem_total);
      up += rec.network.up;
      down += rec.network.down;
    }

    const total = nodes.length;
    const online = liveData.online.length;
    const healthPct = total > 0 ? Math.round((online / total) * 100) : 0;
    const totalTraffic = totalUp + totalDown;
    const upRatio = totalTraffic > 0 ? Math.max(0.08, Math.min(0.92, totalUp / totalTraffic)) : 0.5;
    const quotaPct = quotaLimit > 0 ? (quotaUsed / quotaLimit) * 100 : null;

    return {
      online,
      total,
      healthPct,
      avgCpu: counted ? cpu / counted : 0,
      avgRam: counted ? ram / counted : 0,
      up,
      down,
      totalUp,
      totalDown,
      totalTraffic,
      upRatio,
      quotaUsed,
      quotaLimit,
      quotaPct,
    };
  }, [liveData, nodes]);

  const allOnline = stats.total > 0 && stats.online === stats.total;

  return (
    <section className="rc-panel p-4 sm:p-5">
      {/* Top status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-[var(--amg-glass-border)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="rc-live-dot"
            data-offline={stats.total > 0 && stats.online === 0 ? "true" : undefined}
          />
          <h2 className="text-sm font-semibold tracking-tight text-foreground truncate">
            {t("raceControl.fleetTelemetry")}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="rc-mono text-xs font-semibold text-foreground">
            {stats.online}
            <span className="text-muted-foreground font-normal">/{stats.total}</span>
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold rc-mono",
              allOnline
                ? "bg-[var(--amg-ok)]/14 text-[var(--amg-ok)]"
                : stats.online === 0 && stats.total > 0
                  ? "bg-[var(--amg-crit)]/14 text-[var(--amg-crit)]"
                  : "bg-[var(--amg-warn)]/14 text-[var(--amg-warn)]"
            )}
          >
            {stats.healthPct}%
          </span>
        </div>
      </div>

      {/* Asymmetric Bento Metrics: Left 2x2 (CPU/RAM top, Uplink/Downlink bottom) + Right tall Traffic rail */}
      <div
        className={cn(
          "mt-3.5 grid gap-2.5 grid-cols-1",
          compact
            ? "sm:grid-cols-[minmax(0,1fr)_minmax(132px,0.52fr)]"
            : "sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.44fr)]"
        )}
      >
        {/* Left 2x2 paired grid: Row 1 = CPU & RAM, Row 2 = Uplink & Downlink side-by-side */}
        <div className="grid grid-cols-2 gap-2.5 min-w-0">
          <div className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3 py-2.5 min-w-0 flex flex-col justify-between">
            <div>
              <div className="rc-label">{t("raceControl.avgCpu")}</div>
              <div className="mt-1 rc-mono text-lg font-bold tracking-tight text-foreground">
                {Math.round(stats.avgCpu)}
                <span className="ml-0.5 text-xs font-medium text-muted-foreground">%</span>
              </div>
            </div>
            <div
              className="mt-2 rc-meter"
              data-tone={usageTone(stats.avgCpu) === "ok" ? undefined : usageTone(stats.avgCpu)}
            >
              <span
                style={{
                  transform: `scaleX(${Math.min(100, Math.max(0, stats.avgCpu)) / 100})`,
                }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3 py-2.5 min-w-0 flex flex-col justify-between">
            <div>
              <div className="rc-label">{t("raceControl.avgRam")}</div>
              <div className="mt-1 rc-mono text-lg font-bold tracking-tight text-foreground">
                {Math.round(stats.avgRam)}
                <span className="ml-0.5 text-xs font-medium text-muted-foreground">%</span>
              </div>
            </div>
            <div
              className="mt-2 rc-meter"
              data-tone={usageTone(stats.avgRam) === "ok" ? undefined : usageTone(stats.avgRam)}
            >
              <span
                style={{
                  transform: `scaleX(${Math.min(100, Math.max(0, stats.avgRam)) / 100})`,
                }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3 py-2.5 min-w-0">
            <div className="flex items-center gap-1 rc-label">
              <ArrowUp className="size-3 text-[var(--amg-teal)]" />
              <span>{t("raceControl.uplink")}</span>
            </div>
            <div className="mt-1 rc-mono text-base sm:text-[17px] font-bold tracking-tight text-foreground truncate">
              {formatSpeed(stats.up)}
            </div>
            <div className="mt-1 rc-mono text-[11px] text-muted-foreground truncate">
              {formatBytes(stats.totalUp)}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3 py-2.5 min-w-0">
            <div className="flex items-center gap-1 rc-label">
              <ArrowDown className="size-3 text-[#38BDF8] dark:text-[#38BDF8]" />
              <span>{t("raceControl.downlink")}</span>
            </div>
            <div className="mt-1 rc-mono text-base sm:text-[17px] font-bold tracking-tight text-foreground truncate">
              {formatSpeed(stats.down)}
            </div>
            <div className="mt-1 rc-mono text-[11px] text-muted-foreground truncate">
              {formatBytes(stats.totalDown)}
            </div>
          </div>
        </div>

        {/* Right vertical Traffic Quota tall Bento card */}
        <div
          className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3 py-2.5 min-w-0 flex items-stretch justify-between gap-2.5"
          title={
            stats.quotaLimit > 0
              ? `${formatBytes(stats.quotaUsed)} / ${formatBytes(stats.quotaLimit)} · ↑ ${formatBytes(stats.totalUp)} · ↓ ${formatBytes(stats.totalDown)}`
              : `↑ ${formatBytes(stats.totalUp)} · ↓ ${formatBytes(stats.totalDown)}`
          }
        >
          <div className="flex flex-1 flex-col justify-between gap-2 min-w-0">
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="rc-label truncate">
                  {stats.quotaLimit > 0
                    ? t("raceControl.traffic")
                    : t("nodeCard.totalTraffic", { defaultValue: t("raceControl.traffic") })}
                </span>
                {stats.quotaPct !== null ? (
                  <span
                    className={cn(
                      "rc-mono text-[10px] font-semibold shrink-0",
                      usageTone(stats.quotaPct) === "ok"
                        ? "text-[var(--amg-petronas)] dark:text-[var(--amg-teal)]"
                        : toneClass(usageTone(stats.quotaPct))
                    )}
                  >
                    {stats.quotaPct < 1 && stats.quotaPct > 0
                      ? "<1%"
                      : `${Math.round(stats.quotaPct)}%`}
                  </span>
                ) : null}
              </div>
              <div className="mt-1 rc-mono text-base sm:text-[17px] font-bold tracking-tight text-foreground truncate">
                {formatBytes(stats.quotaLimit > 0 ? stats.quotaUsed : stats.totalTraffic)}
              </div>
              {stats.quotaLimit > 0 ? (
                <div className="mt-0.5 rc-mono text-[10px] text-muted-foreground truncate">
                  / {formatBytes(stats.quotaLimit)}
                </div>
              ) : null}
            </div>

            <div className="space-y-1 rc-mono text-[11px] min-w-0">
              <div className="flex items-center gap-1.5 text-foreground truncate">
                <span className="size-1.5 rounded-full bg-[var(--amg-teal)] shrink-0" />
                <span className="truncate">↑ {formatBytes(stats.totalUp)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                <span className="size-1.5 rounded-full bg-[#38BDF8] shrink-0" />
                <span className="truncate">↓ {formatBytes(stats.totalDown)}</span>
              </div>
            </div>
          </div>

          {/* Vertical dual-segment ratio bar (Uplink bottom + Downlink top) */}
          <div
            className="w-2.5 shrink-0 self-stretch rounded-full bg-[var(--amg-track)] p-[1.5px] flex flex-col justify-end gap-[2px] overflow-hidden"
            aria-hidden="true"
          >
            <span
              className="w-full rounded-full bg-[#38BDF8]/85 transition-[flex-grow] duration-300"
              style={{ flexGrow: Math.max(0.08, 1 - stats.upRatio) }}
            />
            <span
              className="w-full rounded-full bg-gradient-to-t from-[var(--amg-petronas)] to-[var(--amg-teal)] transition-[flex-grow] duration-300"
              style={{ flexGrow: Math.max(0.08, stats.upRatio) }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function RaceClock() {
  const { t, i18n } = useTranslation();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const locale = i18n.language?.replace("_", "-") || "zh-CN";
  const timeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch {
      return "UTC";
    }
  }, []);

  const timeText = now ? now.toLocaleTimeString(locale, { hour12: false }) : "--:--:--";
  const dateText = now
    ? now.toLocaleDateString(locale, {
        month: "short",
        day: "numeric",
        weekday: "short",
      })
    : "—";
  const utcText = now
    ? now.toLocaleTimeString("en-GB", { hour12: false, timeZone: "UTC" })
    : "--:--:--";
  const seconds = now?.getSeconds() ?? 0;
  const secondProgress = now ? (seconds / 60) * 100 : 0;

  const isoWeek = now
    ? (() => {
        const tmp = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        const dayNum = tmp.getUTCDay() || 7;
        tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
        return Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
      })()
    : 0;

  return (
    <div className="rc-panel p-4 h-full flex flex-col justify-between gap-3 min-h-0">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rc-label">
            <Clock className="size-3.5 text-[var(--amg-teal)]" />
            {t("raceControl.sessionClock")}
          </span>
          <span className="rc-mono text-[11px] text-muted-foreground">W{isoWeek}</span>
        </div>
        <div className="mt-2.5 rc-mono text-2xl sm:text-[1.75rem] font-bold tracking-tight text-foreground leading-none">
          {timeText}
        </div>
        <div className="mt-1.5 text-xs text-muted-foreground truncate">{dateText}</div>
      </div>

      <div className="space-y-2.5">
        <div className="rc-meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.min(100, Math.max(0, secondProgress)) / 100})` }} />
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground rc-mono">
          <span className="truncate" title={timeZone}>
            {timeZone}
          </span>
          <span className="shrink-0">UTC {utcText}</span>
        </div>
      </div>
    </div>
  );
}

export type AlertItem = {
  id: string;
  level: "warn" | "crit";
  title: string;
  detail: string;
};

export function useFleetAlerts(nodes: NodeBasicInfo[], liveData: LiveData): AlertItem[] {
  const { t } = useTranslation();
  return useMemo(() => {
    const onlineSet = new Set(liveData.online);
    const list: AlertItem[] = [];

    for (const node of nodes) {
      const online = onlineSet.has(node.uuid);
      const rec = liveData.data[node.uuid];

      if (!online) {
        list.push({
          id: `${node.uuid}-offline`,
          level: "crit",
          title: node.name,
          detail: t("raceControl.agentOffline"),
        });
        continue;
      }

      if (!rec) continue;

      const cpuTone = usageTone(rec.cpu.usage);
      const ramTone = usageTone(pct(rec.ram.used, node.mem_total));
      const diskTone = usageTone(pct(rec.disk.used, node.disk_total));
      const expTone = expiryTone(node.expired_at);

      if (cpuTone === "crit" || cpuTone === "warn") {
        list.push({
          id: `${node.uuid}-cpu`,
          level: cpuTone,
          title: node.name,
          detail: `${t("raceControl.cpu")} ${Math.round(rec.cpu.usage)}%`,
        });
      }
      if (ramTone === "crit" || ramTone === "warn") {
        list.push({
          id: `${node.uuid}-ram`,
          level: ramTone,
          title: node.name,
          detail: `${t("raceControl.ram")} ${Math.round(pct(rec.ram.used, node.mem_total))}%`,
        });
      }
      if (diskTone === "crit" || diskTone === "warn") {
        list.push({
          id: `${node.uuid}-disk`,
          level: diskTone,
          title: node.name,
          detail: `${t("raceControl.disk")} ${Math.round(pct(rec.disk.used, node.disk_total))}%`,
        });
      }
      if (expTone === "crit" || expTone === "warn") {
        list.push({
          id: `${node.uuid}-exp`,
          level: expTone,
          title: node.name,
          detail: expTone === "crit" ? t("raceControl.expired") : t("raceControl.expiresSoon"),
        });
      }
    }

    return list.slice(0, 8);
  }, [liveData, nodes, t]);
}

export function AlertPanel({
  nodes,
  liveData,
}: {
  nodes: NodeBasicInfo[];
  liveData: LiveData;
}) {
  const { t } = useTranslation();
  const alerts = useFleetAlerts(nodes, liveData);

  return (
    <div className="rc-panel p-4 h-full flex flex-col gap-3 min-h-0">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <span className="inline-flex items-center gap-1.5 rc-label">
          <AlertTriangle
            className={cn(
              "size-3.5",
              alerts.length > 0 ? "text-[var(--amg-warn)]" : "text-[var(--amg-ok)]"
            )}
          />
          {t("raceControl.raceAlerts")}
        </span>
        <span
          className={cn(
            "rc-mono rounded-full px-2 py-0.5 text-[11px] font-semibold",
            alerts.length === 0
              ? "bg-[var(--amg-ok)]/14 text-[var(--amg-ok)]"
              : "bg-[var(--amg-crit)]/14 text-[var(--amg-crit)]"
          )}
        >
          {alerts.length}
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="flex flex-1 flex-col items-start justify-center gap-1.5 rounded-2xl bg-[var(--amg-subtle-surface)] px-3.5 py-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--amg-ok)]">
            <CheckCircle2 className="size-4" />
            <span>{t("raceControl.allSystemsGreen")}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t("raceControl.onlineCount", { count: liveData.online.length })}
          </p>
        </div>
      ) : (
        <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="flex items-center gap-2 rounded-xl bg-[var(--amg-subtle-surface)] px-2.5 py-2 text-xs"
            >
              {alert.level === "crit" ? (
                <WifiOff className="size-3.5 text-[var(--amg-crit)] shrink-0" />
              ) : (
                <AlertTriangle className="size-3.5 text-[var(--amg-warn)] shrink-0" />
              )}
              <span className="font-medium truncate flex-1">{alert.title}</span>
              <span className="rc-mono text-[11px] text-muted-foreground shrink-0">
                {alert.detail}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SpeedTrend({ liveData }: { liveData: LiveData }) {
  const { t } = useTranslation();
  const uid = useId().replace(/:/g, "");
  const [history, setHistory] = useState<{ up: number; down: number }[]>([]);
  const liveRef = useRef(liveData);
  liveRef.current = liveData;

  useEffect(() => {
    const push = () => {
      const values = Object.values(liveRef.current.data || {});
      const up = values.reduce((acc, n) => acc + (n.network?.up || 0), 0);
      const down = values.reduce((acc, n) => acc + (n.network?.down || 0), 0);
      setHistory((prev) => [...prev, { up, down }].slice(-40));
    };
    push();
    const id = window.setInterval(push, 2000);
    return () => window.clearInterval(id);
  }, []);

  const latest = history[history.length - 1] || { up: 0, down: 0 };

  const chart = useMemo(() => {
    const w = 320;
    const h = 96;
    const padX = 2;
    const padY = 8;
    if (history.length === 0) {
      return { upPath: "", downPath: "", upArea: "", downArea: "", w, h };
    }

    const ups = history.map((p) => p.up);
    const downs = history.map((p) => p.down);
    const lo = Math.min(...ups, ...downs);
    const hi = Math.max(...ups, ...downs);
    const flat = hi <= lo;
    const pad = flat ? Math.max(hi * 0.25, 1) : Math.max((hi - lo) * 0.3, hi * 0.05, 1);
    const domainLo = flat ? Math.max(0, hi - pad) : Math.max(0, lo - pad);
    const domainHi = hi + pad;
    const span = Math.max(domainHi - domainLo, 1);

    const xAt = (i: number) =>
      history.length === 1 ? w / 2 : padX + (i / (history.length - 1)) * (w - padX * 2);
    const yAt = (v: number) => h - padY - ((v - domainLo) / span) * (h - padY * 2);

    const toLine = (series: number[]) =>
      series.map((v, i) => `${i === 0 ? "M" : "L"}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(" ");

    const toArea = (series: number[]) => {
      const line = toLine(series);
      if (!line) return "";
      return `${line} L${xAt(series.length - 1).toFixed(1)},${h} L${xAt(0).toFixed(1)},${h} Z`;
    };

    return {
      upPath: toLine(ups),
      downPath: toLine(downs),
      upArea: toArea(ups),
      downArea: toArea(downs),
      w,
      h,
    };
  }, [history]);

  return (
    <div className="rc-panel p-4 h-full flex flex-col gap-3 min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 shrink-0">
        <span className="inline-flex items-center gap-1.5 rc-label">
          <Activity className="size-3.5 text-[var(--amg-teal)]" />
          {t("raceControl.networkPace")}
        </span>
        <div className="flex items-center gap-2.5 text-right rc-mono text-[11px]">
          <span className="inline-flex items-center gap-1 font-semibold text-foreground">
            <span className="size-1.5 rounded-full bg-[var(--amg-teal)]" />
            ↑ {formatSpeed(latest.up)}
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-[var(--amg-petronas)]" />
            ↓ {formatSpeed(latest.down)}
          </span>
        </div>
      </div>

      <div className="relative flex-1 min-h-[5.5rem] rounded-2xl overflow-hidden bg-[var(--amg-subtle-surface)]">
        <svg
          className="absolute inset-0 size-full"
          viewBox={`0 0 ${chart.w} ${chart.h}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`up-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--amg-teal)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--amg-teal)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`down-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--amg-petronas)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--amg-petronas)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {chart.downArea ? <path d={chart.downArea} fill={`url(#down-${uid})`} /> : null}
          {chart.upArea ? <path d={chart.upArea} fill={`url(#up-${uid})`} /> : null}
          {chart.downPath ? (
            <path
              d={chart.downPath}
              fill="none"
              stroke="var(--amg-petronas)"
              strokeWidth="1.6"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}
          {chart.upPath ? (
            <path
              d={chart.upPath}
              fill="none"
              stroke="var(--amg-teal)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}
        </svg>
      </div>
    </div>
  );
}

export function RegionOverview({
  nodes,
  liveData,
  selectedRegion,
  onSelectRegion,
}: {
  nodes: NodeBasicInfo[];
  liveData: LiveData;
  selectedRegion?: string | null;
  onSelectRegion?: (region: string | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.toLowerCase().startsWith("zh") ? "zh" : "en";

  const regions = useMemo(() => {
    const onlineSet = new Set(liveData.online);
    const map = new Map<string, { total: number; online: number }>();
    for (const node of nodes) {
      const key = node.region || "??";
      const cur = map.get(key) || { total: 0, online: 0 };
      cur.total += 1;
      if (onlineSet.has(node.uuid)) cur.online += 1;
      map.set(key, cur);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [liveData.online, nodes]);

  return (
    <div className="rc-panel p-4 h-full flex flex-col gap-3 min-h-0">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <span className="inline-flex items-center gap-1.5 rc-label">
          <Globe2 className="size-3.5 text-[var(--amg-teal)]" />
          {t("raceControl.regions")}
        </span>
        <span className="rc-mono text-[11px] text-muted-foreground">{regions.length}</span>
      </div>

      <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
        {regions.map(([region, info]) => {
          const label =
            region === "??"
              ? t("mapView.regionUnknown", { defaultValue: t("raceControl.unknown") })
              : getRegionDisplayName(region, lang);
          const active = selectedRegion === region;
          return (
            <button
              key={region}
              type="button"
              onClick={() => onSelectRegion?.(active ? null : region)}
              className={cn(
                "w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer",
                active
                  ? "bg-[var(--amg-teal)]/16 text-foreground ring-1 ring-[var(--amg-teal)]/45"
                  : "bg-[var(--amg-subtle-surface)] hover:bg-[var(--amg-focus-row)]"
              )}
            >
              <span className="min-w-0 flex items-center gap-2 font-medium">
                <Flag flag={region === "??" ? "UN" : region} />
                <span className="truncate">{label}</span>
              </span>
              <span className="rc-mono text-[11px] font-semibold text-muted-foreground shrink-0">
                <span className="text-foreground">{info.online}</span>/{info.total}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export { formatSpeed, formatUptime, Cpu, HardDrive, MemoryStick };

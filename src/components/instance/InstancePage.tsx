"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Cpu,
  Gauge,
  Network,
  Thermometer,
} from "lucide-react";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useTranslation } from "react-i18next";
import type { LivePingEntry, Record as LiveRecord } from "@/types/LiveData";
import Flag from "@/components/Flag";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { useNodeList } from "@/contexts/NodeListContext";
import { liveDataToRecords } from "@/utils/RecordHelper";
import LoadChart from "./LoadChart";
import PingChart from "./PingChart";
import { StatusMeter } from "@/components/race/StatusMeter";
import { TrafficQuota } from "@/components/race/TrafficQuota";
import { NodeBillingMeta } from "@/components/race/NodeBillingMeta";
import { formatSpeed } from "@/components/race/OverviewModules";
import { formatUptime, pct, toneClass } from "@/lib/statusTone";
import { formatBytes } from "@/utils/unitHelper";
import { getRegionDisplayName } from "@/utils/regionHelper";
import SpaLink from "@/components/SpaLink";
import { cn } from "@/lib/utils";

const DetailsGrid = dynamic(
  () => import("@/components/DetailsGrid").then((mod) => ({ default: mod.DetailsGrid })),
  { ssr: false }
);

interface InstancePageProps {
  uuid: string;
}

function getLatencyTone(ms: number): "ok" | "warn" | "crit" {
  if (ms < 0) return "crit";
  if (ms <= 80) return "ok";
  if (ms <= 190) return "warn";
  return "crit";
}

function getLoadTone(load1: number, cores: number): "ok" | "warn" | "crit" {
  const ratio = cores > 0 ? load1 / cores : load1;
  if (ratio >= 1.2) return "crit";
  if (ratio >= 0.7) return "warn";
  return "ok";
}

export default function InstancePage({ uuid }: InstancePageProps) {
  const { t, i18n } = useTranslation();
  const { themeConfig } = useTheme();
  const { onRefresh, live_data } = useLiveData();
  const [recent, setRecent] = useState<LiveRecord[]>([]);
  const { nodeList } = useNodeList();
  const length = 30 * 5;
  const [chartView, setChartView] = useState<"load" | "ping">("load");
  const [specsOpen, setSpecsOpen] = useState(false);
  const chartSectionRef = useRef<HTMLDivElement>(null);

  const node = nodeList?.find((n) => n.uuid === uuid);
  const live = live_data?.data?.data?.[uuid];
  const online = live_data?.data?.online?.includes(uuid) ?? false;
  const regionLang = i18n.language?.toLowerCase().startsWith("zh") ? "zh" : "en";

  useEffect(() => {
    if (!uuid) return;

    fetch(`/api/recent/${uuid}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data?.data)) {
          setRecent(data.data.slice(-length));
        }
      })
      .catch(() => {
        setRecent([]);
      });
  }, [uuid, length]);

  useEffect(() => {
    const unsubscribe = onRefresh((resp) => {
      if (!uuid) return;
      const data = resp.data.data[uuid];
      if (!data) return;

      setRecent((prev) => {
        const exists = prev.some((item) => item.updated_at === data.updated_at);
        if (exists) return prev;
        return [...prev, data].slice(-length);
      });
    });

    return unsubscribe;
  }, [onRefresh, uuid, length]);

  const meters = useMemo(() => {
    if (!node || !live) return null;
    return {
      cpu: live.cpu.usage,
      ram: pct(live.ram.used, node.mem_total),
      disk: pct(live.disk.used, node.disk_total),
      swap: node.swap_total > 0 ? pct(live.swap.used, node.swap_total) : 0,
      up: live.network.up,
      down: live.network.down,
      uptime: live.uptime,
      load: live.load,
      tcp: live.connections.tcp,
      udp: live.connections.udp,
      process: live.process,
      temp: typeof live.temp === "number" && live.temp > 0 ? live.temp : null,
    };
  }, [live, node]);

  const parsedTags = useMemo(() => {
    if (!node?.tags?.trim()) return [];
    return node.tags
      .split(/[;,]/)
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 6);
  }, [node?.tags]);

  const pingEntries = useMemo<[string, LivePingEntry][]>(() => {
    if (!live?.ping) return [];
    return Object.entries(live.ping).filter(([, item]) => Boolean(item?.name));
  }, [live?.ping]);

  const regionName = node?.region
    ? getRegionDisplayName(node.region, regionLang)
    : "—";

  const coreBadge =
    node?.cpu_cores && node.cpu_physical_cores
      ? t("raceControl.physicalCores", {
          vcpu: node.cpu_cores,
          phys: node.cpu_physical_cores,
          defaultValue: `${node.cpu_cores} vCPU · ${node.cpu_physical_cores} Phys`,
        })
      : node?.cpu_cores
        ? t("raceControl.cores", { count: node.cpu_cores })
        : null;

  const jumpToPingHistory = () => {
    setChartView("ping");
    chartSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-3 sm:px-5 space-y-5">
      {/* Back navigation + View switcher header */}
      <div className="rc-reveal-fade flex flex-wrap items-center justify-between gap-3">
        <GlassButton
          asChild
          size="md"
          tint={0.35}
          icon={<ArrowLeft className="size-4" />}
          iconPosition="start"
        >
          <SpaLink href="/">{t("raceControl.backHome")}</SpaLink>
        </GlassButton>

        <GlassTabs<"load" | "ping">
          aria-label={t("nodeCard.chart", { defaultValue: "Chart" })}
          size="md"
          value={chartView}
          onValueChange={setChartView}
          highlightClassName="bg-white dark:bg-[#2E2E38]"
          options={[
            { value: "load", label: t("nodeCard.load") },
            { value: "ping", label: t("nodeCard.ping") },
          ]}
        />
      </div>

      {/* Hero Identity + 6-Metric Realtime Telemetry Card */}
      <section className="rc-panel rc-reveal rc-delay-1 p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="mt-1 shrink-0">
              <Flag flag={node?.region ?? ""} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="max-w-full text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                  {node?.name ?? uuid}
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    online
                      ? "bg-[var(--amg-ok)]/14 text-[var(--amg-ok)]"
                      : "bg-[var(--amg-crit)]/14 text-[var(--amg-crit)]"
                  )}
                >
                  <span className="rc-live-dot" data-offline={!online || undefined} />
                  {online ? t("raceControl.statusLive") : t("raceControl.statusOffline")}
                </span>
                {node?.group ? (
                  <span className="inline-flex items-center rounded-full border border-[var(--amg-glass-border)] bg-[var(--amg-subtle-surface)] px-2.5 py-0.5 text-[11px] font-medium text-foreground/85">
                    {node.group}
                  </span>
                ) : null}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                <span>{regionName}</span>
                {node?.os ? <span>· {node.os}</span> : null}
                {node?.arch ? <span className="rc-mono">· {node.arch}</span> : null}
                {node?.virtualization ? (
                  <span className="rc-mono">· {node.virtualization}</span>
                ) : null}
                {coreBadge ? <span className="rc-mono">· {coreBadge}</span> : null}
              </div>

              {parsedTags.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {parsedTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[var(--amg-teal)]/12 px-2 py-0.5 text-[11px] font-medium text-[var(--amg-petronas)] dark:text-[var(--amg-teal)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] sm:flex sm:w-auto sm:flex-wrap items-stretch gap-2.5 rc-mono text-xs shrink-0">
            <div className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3.5 py-2 flex flex-col justify-center">
              <div className="text-[11px] font-sans text-muted-foreground">
                {t("raceControl.uptime")}
              </div>
              <div className="mt-0.5 font-semibold text-foreground">
                {formatUptime(meters?.uptime ?? 0)}
              </div>
            </div>
            {node ? (
              <div className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3.5 py-2 min-w-0 sm:min-w-[168px]">
                <NodeBillingMeta node={node} layout="row" bare />
              </div>
            ) : null}
          </div>
        </div>

        {/* 6-Metric Realtime Bento Strip */}
        {meters ? (
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {/* 1. CPU */}
            <div className="rounded-2xl bg-[var(--amg-subtle-surface)] p-3.5 min-w-0">
              <StatusMeter label={t("raceControl.cpu")} value={meters.cpu} />
              <div className="mt-1.5 flex items-center justify-between gap-1 rc-mono text-[11px] text-muted-foreground">
                <span className="truncate">
                  {node?.cpu_cores ? t("raceControl.cores", { count: node.cpu_cores }) : "—"}
                </span>
                {meters.temp !== null ? (
                  <span className="inline-flex items-center gap-0.5 text-foreground shrink-0">
                    <Thermometer className="size-3 text-[var(--amg-teal)]" />
                    {meters.temp.toFixed(0)}°C
                  </span>
                ) : null}
              </div>
            </div>

            {/* 2. RAM */}
            <div className="rounded-2xl bg-[var(--amg-subtle-surface)] p-3.5 min-w-0">
              <StatusMeter label={t("raceControl.ram")} value={meters.ram} />
              <div className="mt-1.5 rc-mono text-[11px] text-muted-foreground truncate">
                {live
                  ? `${formatBytes(live.ram.used)} / ${formatBytes(node?.mem_total || 0)}`
                  : "—"}
              </div>
            </div>

            {/* 3. Disk */}
            <div className="rounded-2xl bg-[var(--amg-subtle-surface)] p-3.5 min-w-0">
              <StatusMeter label={t("raceControl.disk")} value={meters.disk} />
              <div className="mt-1.5 rc-mono text-[11px] text-muted-foreground truncate">
                {live
                  ? `${formatBytes(live.disk.used)} / ${formatBytes(node?.disk_total || 0)}`
                  : "—"}
              </div>
            </div>

            {/* 4. System Load (1m / 5m / 15m) */}
            <div className="rounded-2xl bg-[var(--amg-subtle-surface)] p-3.5 min-w-0">
              <div className="flex items-center justify-between gap-1 rc-label">
                <span className="inline-flex items-center gap-1 truncate">
                  <Gauge className="size-3 shrink-0 text-[var(--amg-teal)]" />
                  {t("raceControl.loadAvg", { defaultValue: "Load Avg" })}
                </span>
              </div>
              <div
                className={cn(
                  "mt-1.5 rc-mono text-base font-bold leading-tight",
                  toneClass(getLoadTone(meters.load.load1, node?.cpu_cores ?? 1))
                )}
              >
                {meters.load.load1.toFixed(2)}
              </div>
              <div className="mt-1 rc-mono text-[11px] text-muted-foreground truncate">
                {meters.load.load5.toFixed(2)} · {meters.load.load15.toFixed(2)}
              </div>
            </div>

            {/* 5. Realtime Network */}
            <div className="rounded-2xl bg-[var(--amg-subtle-surface)] p-3.5 min-w-0">
              <div className="rc-label">
                {t("raceControl.networkSpeed", { defaultValue: "Network" })}
              </div>
              <div className="mt-1.5 space-y-0.5 rc-mono text-xs font-semibold">
                <div className="flex items-center gap-1 text-foreground truncate">
                  <ArrowUp className="size-3 shrink-0 text-[var(--amg-teal)]" />
                  <span className="truncate">{formatSpeed(meters.up)}</span>
                </div>
                <div className="flex items-center gap-1 text-muted-foreground truncate">
                  <ArrowDown className="size-3 shrink-0 text-[var(--amg-petronas)]" />
                  <span className="truncate">{formatSpeed(meters.down)}</span>
                </div>
              </div>
            </div>

            {/* 6. Connections & Processes (plus Swap if enabled) */}
            <div className="rounded-2xl bg-[var(--amg-subtle-surface)] p-3.5 min-w-0">
              <div className="flex items-center gap-1 rc-label">
                <Network className="size-3 shrink-0 text-[var(--amg-teal)]" />
                <span className="truncate">
                  {t("raceControl.connAndProc", { defaultValue: "Conn & Proc" })}
                </span>
              </div>
              <div className="mt-1.5 rc-mono text-xs font-semibold text-foreground truncate">
                {meters.tcp} TCP · {meters.udp} UDP
              </div>
              <div className="mt-1 rc-mono text-[11px] text-muted-foreground truncate">
                {t("raceControl.processes")}: {meters.process}
                {node?.swap_total ? ` · Swap ${Math.round(meters.swap)}%` : ""}
              </div>
            </div>
          </div>
        ) : null}

        {node ? (
          <div className="mt-3 rounded-2xl bg-[var(--amg-subtle-surface)] px-3.5 py-2.5">
            <TrafficQuota node={node} rec={live} variant="large" showMode />
          </div>
        ) : null}
      </section>

      {/* Live Network Latency Overview (auto-populated from real-time heartbeat ping stats) */}
      {themeConfig.showLiveLatency && pingEntries.length > 0 ? (
        <section className="rc-panel rc-reveal rc-delay-2 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-[var(--amg-teal)]" />
              <h2 className="text-sm font-semibold text-foreground">
                {t("raceControl.liveLatency", { defaultValue: "Live Latency" })}
              </h2>
            </div>
            {chartView !== "ping" ? (
              <button
                type="button"
                onClick={jumpToPingHistory}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-[var(--amg-petronas)] dark:text-[var(--amg-teal)] transition-colors hover:bg-[var(--amg-teal)]/10 cursor-pointer"
              >
                <span>{t("raceControl.viewPingHistory", { defaultValue: "View history" })}</span>
                <ArrowRight className="size-3.5" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pingEntries.map(([taskId, ping]) => {
              const latencyTone = getLatencyTone(ping.latest);
              const lossVal = Number.isFinite(ping.loss) ? ping.loss : 0;
              const lossTone =
                lossVal >= 5 ? "crit" : lossVal > 0 ? "warn" : "ok";

              return (
                <button
                  key={taskId}
                  type="button"
                  onClick={jumpToPingHistory}
                  className="rc-subpanel rc-tile-interactive px-3.5 py-3 text-left cursor-pointer min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground truncate">
                      {ping.name}
                    </span>
                    <span
                      className={cn(
                        "rc-mono shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        lossTone === "ok"
                          ? "bg-[var(--amg-ok)]/14 text-[var(--amg-ok)]"
                          : lossTone === "warn"
                            ? "bg-[var(--amg-warn)]/16 text-[var(--amg-warn)]"
                            : "bg-[var(--amg-crit)]/16 text-[var(--amg-crit)]"
                      )}
                    >
                      {lossVal.toFixed(1)}% {t("raceControl.lossLabel", { defaultValue: "Loss" })}
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <span
                      className={cn(
                        "rc-mono text-xl font-bold tracking-tight",
                        latencyTone === "ok"
                          ? "text-[var(--amg-ok)]"
                          : latencyTone === "warn"
                            ? "text-foreground"
                            : "text-[var(--amg-warn)]"
                      )}
                    >
                      {ping.latest >= 0 ? Math.round(ping.latest) : "—"}
                      <span className="ml-1 text-xs font-medium text-muted-foreground">ms</span>
                    </span>
                    <span className="rc-mono text-[11px] text-muted-foreground truncate">
                      {t("raceControl.avgShort", { defaultValue: "Avg" })}{" "}
                      {Math.round(ping.avg)} ms · {Math.round(ping.min)}–{Math.round(ping.max)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Main Analytics + Hardware Specs (Desktop 2-col sticky, Tablet 2-col below, Mobile accordion) */}
      <div
        ref={chartSectionRef}
        className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_350px] gap-5 items-start"
      >
        <div className="rc-panel rc-reveal-fade rc-delay-2 p-3.5 sm:p-5 overflow-hidden min-w-0">
          <div key={chartView} className="rc-view-enter">
            {chartView === "load" ? (
              <LoadChart uuid={uuid} data={liveDataToRecords(uuid, recent)} />
            ) : (
              <PingChart uuid={uuid} />
            )}
          </div>
        </div>

        {/* Hardware specs: sticky right rail on xl+, 2-col grid on md-lg, smooth collapsible on mobile */}
        <aside className="xl:sticky xl:top-20 rc-reveal rc-delay-4">
          <div className="rc-panel p-4 sm:p-5">
            <button
              type="button"
              onClick={() => setSpecsOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 text-left md:pointer-events-none cursor-pointer md:cursor-default rc-touch-target"
              aria-expanded={specsOpen}
            >
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <Cpu className="size-4 text-[var(--amg-teal)]" />
                {t("raceControl.hardwareSpecs")}
              </span>
              <ChevronDown
                className="md:hidden size-4 text-muted-foreground rc-chevron"
                data-open={specsOpen ? "true" : undefined}
              />
            </button>

            <div
              className="rc-collapse md:grid-rows-[1fr] md:opacity-100"
              data-open={specsOpen ? "true" : undefined}
            >
              <div className="rc-collapse__inner">
                <div className="mt-3.5">
                  <DetailsGrid box align="start" uuid={uuid} />
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useTranslation } from "react-i18next";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { formatBytes } from "@/utils/unitHelper";
import { useNodeList } from "@/contexts/NodeListContext";
import fillMissingTimePoints, { type RecordFormat } from "@/utils/RecordHelper";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { usePublicInfo } from "@/contexts/PublicInfoContext";
import Loading from "@/components/loading";

type LoadChartProps = {
  uuid: string;
  data: RecordFormat[];
  intervalSec?: number;
};

const LoadChart = ({ uuid, data = [] }: LoadChartProps) => {
  const { t } = useTranslation();
  const uid = useId().replace(/:/g, "");
  const { live_data: all_live_data } = useLiveData();
  const { nodeList } = useNodeList();
  const { publicInfo } = usePublicInfo();
  const max_record_preserve_time = publicInfo?.record_preserve_time || 0;
  const [hoursView, setHoursView] = useState<string>("real-time");
  const [remoteData, setRemoteData] = useState<RecordFormat[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const presetViews = useMemo(
    () => [
      { label: t("chart.hours", { count: 4 }), value: "hours-4", hours: 4 },
      { label: t("chart.days", { count: 1 }), value: "hours-24", hours: 24 },
      { label: t("chart.days", { count: 7 }), value: "hours-168", hours: 168 },
      { label: t("chart.days", { count: 30 }), value: "hours-720", hours: 720 },
    ],
    [t]
  );

  const availableViews = useMemo(() => {
    const views: { label: string; value: string; hours?: number }[] = [
      { label: t("common.real_time"), value: "real-time" },
    ];

    if (typeof max_record_preserve_time === "number" && max_record_preserve_time > 0) {
      for (const v of presetViews) {
        if (max_record_preserve_time >= v.hours) {
          views.push({ label: v.label, value: v.value, hours: v.hours });
        }
      }
      const maxPreset = presetViews[presetViews.length - 1];
      const shouldAddDynamic =
        max_record_preserve_time > maxPreset.hours ||
        (max_record_preserve_time > 4 &&
          !presetViews.some((v) => v.hours === max_record_preserve_time));

      if (shouldAddDynamic) {
        const dynamicLabel =
          max_record_preserve_time % 24 === 0
            ? `${t("chart.days", { count: Math.floor(max_record_preserve_time / 24) })}`
            : `${t("chart.hours", { count: max_record_preserve_time })}`;
        views.push({
          label: dynamicLabel,
          value: `hours-${max_record_preserve_time}`,
          hours: max_record_preserve_time,
        });
      }
    }

    return views;
  }, [max_record_preserve_time, presetViews, t]);

  useEffect(() => {
    if (availableViews.length > 0) {
      setHoursView(availableViews[0].value);
    }
  }, [max_record_preserve_time, availableViews]);

  useEffect(() => {
    const selected = availableViews.find((v) => v.value === hoursView);
    if (!uuid) return;
    if (!selected || !selected.hours) {
      setRemoteData(null);
      setError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`/api/records/load?uuid=${uuid}&hours=${selected.hours}`)
      .then((res) => {
        if (!res.ok) throw new Error(res.statusText);
        return res.json();
      })
      .then((resp) => {
        const records = resp.data?.records || [];
        const gpuDevices = resp.data?.gpu_devices || {};

        const mergedRecords = records.map((record: RecordFormat) => {
          const gpuDetailed = [];

          for (const deviceIndex in gpuDevices) {
            const device = gpuDevices[deviceIndex];
            const gpuRecord = device.records?.find(
              (gr: { time: string }) =>
                new Date(gr.time).getTime() === new Date(record.time).getTime()
            );

            if (gpuRecord) {
              gpuDetailed.push({
                usage: gpuRecord.utilization,
                memory: (gpuRecord.mem_used / gpuRecord.mem_total) * 100,
                temperature: gpuRecord.temperature,
                device_index: gpuRecord.device_index,
                device_name: gpuRecord.device_name,
                mem_total: gpuRecord.mem_total,
                mem_used: gpuRecord.mem_used,
              });
            }
          }

          return {
            ...record,
            gpu_detailed: gpuDetailed.length > 0 ? gpuDetailed : undefined,
          };
        });

        mergedRecords.sort(
          (a: RecordFormat, b: RecordFormat) =>
            new Date(a.time).getTime() - new Date(b.time).getTime()
        );
        setRemoteData(mergedRecords);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Error");
        setLoading(false);
      });
  }, [hoursView, uuid, availableViews]);

  const colors = ["#00A8A0", "#38BDF8", "#A78BFA", "#27F4D2"];
  const primaryColor = colors[0];
  const secondaryColor = colors[1];
  const chartMargin = { top: 6, right: 12, bottom: 0, left: 12 };
  const live_data = all_live_data?.data?.data[uuid ?? ""];
  const node = nodeList?.find((n) => n.uuid === uuid);

  const minute = 60;
  const hour = minute * 60;
  const MAX_REALTIME_POINTS = 30 * 5;
  const isRealtime = hoursView === "real-time";
  const realtimeData = Array.isArray(data) ? data.slice(-MAX_REALTIME_POINTS) : data;

  const chartData = isRealtime
    ? realtimeData
    : hoursView === presetViews[0].value
      ? fillMissingTimePoints(remoteData ?? [], minute, hour * 4, minute * 2)
      : (() => {
          const selectedHours =
            presetViews.find((v) => v.value === hoursView)?.hours ||
            availableViews.find((v) => v.value === hoursView)?.hours ||
            24;
          const interval = selectedHours > 120 ? hour : minute * 15;
          const maxGap = interval * 2;
          return fillMissingTimePoints(
            remoteData ?? [],
            interval,
            hour * selectedHours,
            maxGap
          );
        })();

  const timeFormatter = (value: string, index: number) => {
    if (index === 0 || index === chartData.length - 1) {
      if (presetViews[0].value === hoursView || hoursView === "real-time") {
        return new Date(value).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
      return new Date(value).toLocaleDateString([], {
        month: "2-digit",
        day: "2-digit",
      });
    }
    return "";
  };

  const labelFormatter = (value: string) => {
    const date = new Date(value);
    if (hoursView === "real-time") {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    }
    return date.toLocaleString([], {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const percentageFormatter = (value: number) => `${value.toFixed(2)}%`;

  const renderHeader = (title: string, rightText: React.ReactNode) => (
    <div className="flex items-start justify-between gap-3 pb-1 min-h-[38px]">
      <h3 className="text-sm font-semibold tracking-tight text-foreground">{title}</h3>
      <div className="rc-mono text-xs text-muted-foreground text-right leading-snug shrink-0">
        {rightText}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-full">
      <div className="w-full overflow-x-auto pb-1">
        <div className="w-max mx-auto">
          <GlassTabs
            aria-label={t("nodeCard.load")}
            size="sm"
            value={hoursView}
            onValueChange={setHoursView}
            highlightClassName="bg-white dark:bg-[#2E2E38]"
            options={availableViews.map((view) => ({
              value: view.value,
              label: view.label,
            }))}
          />
        </div>
      </div>

      {loading ? (
        <div className="w-full text-center">
          <Loading />
        </div>
      ) : null}

      {error ? (
        <div className="w-full text-center text-xs font-medium text-[var(--amg-crit)]">
          {error}
        </div>
      ) : null}

      <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* 1. CPU */}
        <div className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2 min-w-0">
          {renderHeader(
            t("raceControl.cpu"),
            live_data?.cpu?.usage !== undefined ? `${live_data.cpu.usage.toFixed(2)}%` : "—"
          )}
          <ChartContainer
            config={{
              cpu: { label: t("raceControl.cpu"), color: primaryColor },
            }}
          >
            <AreaChart data={chartData} accessibilityLayer margin={chartMargin}>
              <defs>
                <linearGradient id={`cpu-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={primaryColor} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={primaryColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickFormatter={timeFormatter}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
                orientation="left"
                type="number"
                tick={{ dx: -8 }}
                mirror
              />
              <ChartTooltip
                cursor={false}
                formatter={percentageFormatter}
                content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
              />
              <Area
                dataKey="cpu"
                animationDuration={0}
                stroke={primaryColor}
                strokeWidth={2}
                fill={`url(#cpu-${uid})`}
                dot={false}
              />
            </AreaChart>
          </ChartContainer>
        </div>

        {/* 2. RAM & Swap */}
        <div className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2 min-w-0">
          {renderHeader(
            t("raceControl.ram"),
            <div className="flex flex-col items-end">
              <span className="text-foreground font-medium">
                {live_data?.ram?.used !== undefined
                  ? `${formatBytes(live_data.ram.used)} / ${formatBytes(node?.mem_total || 0)}`
                  : "—"}
              </span>
              {node?.swap_total ? (
                <span className="text-[11px] opacity-75">
                  Swap {formatBytes(live_data?.swap?.used || 0)} / {formatBytes(node.swap_total)}
                </span>
              ) : null}
            </div>
          )}
          <ChartContainer
            config={{
              ram: { label: t("raceControl.ram"), color: primaryColor },
              swap: { label: t("nodeCard.swap"), color: secondaryColor },
            }}
          >
            <AreaChart
              data={chartData.map((item) => ({
                time: item.time,
                ram:
                  node?.mem_total && node.mem_total > 0
                    ? ((item.ram ?? 0) / node.mem_total) * 100
                    : 0,
                ram_raw: item.ram,
                swap:
                  node?.swap_total && node.swap_total > 0
                    ? ((item.swap ?? 0) / node.swap_total) * 100
                    : 0,
                swap_raw: item.swap,
                client: item.client,
              }))}
              accessibilityLayer
              margin={chartMargin}
            >
              <defs>
                <linearGradient id={`ram-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={primaryColor} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={primaryColor} stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id={`swap-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={secondaryColor} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={secondaryColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickFormatter={timeFormatter}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
                orientation="left"
                type="number"
                tick={{ dx: -8 }}
                mirror
              />
              <ChartTooltip
                cursor={false}
                formatter={(value, name, props) => {
                  const payload = props?.payload || {};
                  const rawValue =
                    name === "ram" ? (payload.ram_raw ?? 0) : (payload.swap_raw ?? 0);
                  let percent = 0;
                  if (typeof value === "number") percent = value;
                  else if (typeof value === "string") percent = parseFloat(value) || 0;
                  else if (Array.isArray(value))
                    percent = typeof value[0] === "number" ? value[0] : parseFloat(value[0] || "0");
                  return `${formatBytes(rawValue)} (${percent.toFixed(0)}%)`;
                }}
                content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
              />
              <Area
                dataKey="ram"
                animationDuration={0}
                stroke={primaryColor}
                strokeWidth={2}
                fill={`url(#ram-${uid})`}
                dot={false}
              />
              {node?.swap_total ? (
                <Area
                  dataKey="swap"
                  animationDuration={0}
                  stroke={secondaryColor}
                  strokeWidth={1.75}
                  fill={`url(#swap-${uid})`}
                  dot={false}
                />
              ) : null}
            </AreaChart>
          </ChartContainer>
        </div>

        {/* 3. Network Speed (Wide full-span tile for crisp throughput tracking) */}
        <div className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2 min-w-0 md:col-span-2">
          {renderHeader(
            t("nodeCard.networkSpeed"),
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5">
              <span className="text-foreground font-medium">
                ↑ {formatBytes(live_data?.network.up || 0)}/s
              </span>
              <span>↓ {formatBytes(live_data?.network.down || 0)}/s</span>
            </div>
          )}
          <ChartContainer
            className="aspect-[16/7] md:aspect-[24/7] max-h-[240px] w-full"
            config={{
              net_in: { label: t("chart.network_down"), color: secondaryColor },
              net_out: { label: t("chart.network_up"), color: primaryColor },
            }}
          >
            <LineChart data={chartData} accessibilityLayer margin={chartMargin}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickFormatter={timeFormatter}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${formatBytes(value)}`}
                orientation="left"
                type="number"
                tick={{ dx: -8 }}
                mirror
              />
              <ChartTooltip
                cursor={false}
                formatter={(value) => `${formatBytes(Number(value) || 0)}/s`}
                content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
              />
              <Line
                dataKey="net_out"
                animationDuration={0}
                stroke={primaryColor}
                strokeWidth={2}
                dot={false}
              />
              <Line
                dataKey="net_in"
                animationDuration={0}
                stroke={secondaryColor}
                strokeWidth={1.8}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        </div>

        {/* 4. Disk */}
        <div className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2 min-w-0">
          {renderHeader(
            t("raceControl.disk"),
            live_data?.disk?.used !== undefined
              ? `${formatBytes(live_data.disk.used)} / ${formatBytes(node?.disk_total || 0)}`
              : "—"
          )}
          <ChartContainer
            config={{
              disk: { label: t("raceControl.disk"), color: primaryColor },
            }}
          >
            <AreaChart data={chartData} accessibilityLayer margin={chartMargin}>
              <defs>
                <linearGradient id={`disk-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={primaryColor} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={primaryColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickFormatter={timeFormatter}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                domain={[0, node?.disk_total && node.disk_total > 0 ? node.disk_total : 100]}
                tickFormatter={(value) => `${formatBytes(value)}`}
                orientation="left"
                type="number"
                tick={{ dx: -8 }}
                mirror
              />
              <ChartTooltip
                cursor={false}
                formatter={formatBytes}
                content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
              />
              <Area
                dataKey="disk"
                animationDuration={0}
                stroke={primaryColor}
                strokeWidth={2}
                fill={`url(#disk-${uid})`}
                dot={false}
              />
            </AreaChart>
          </ChartContainer>
        </div>

        {/* 5. Load Average (1m) */}
        <div className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2 min-w-0">
          {renderHeader(
            t("raceControl.loadAvg", { defaultValue: "Load Avg" }),
            live_data?.load
              ? `${live_data.load.load1.toFixed(2)} · ${live_data.load.load5.toFixed(2)} · ${live_data.load.load15.toFixed(2)}`
              : "—"
          )}
          <ChartContainer
            config={{
              load: { label: t("raceControl.load"), color: colors[2] },
            }}
          >
            <AreaChart data={chartData} accessibilityLayer margin={chartMargin}>
              <defs>
                <linearGradient id={`load-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors[2]} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={colors[2]} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickFormatter={timeFormatter}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                domain={[0, "auto"]}
                tickFormatter={(value) => Number(value).toFixed(2)}
                orientation="left"
                type="number"
                tick={{ dx: -8 }}
                mirror
              />
              <ChartTooltip
                cursor={false}
                formatter={(value) => Number(value).toFixed(2)}
                content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
              />
              <Area
                dataKey="load"
                animationDuration={0}
                stroke={colors[2]}
                strokeWidth={2}
                fill={`url(#load-${uid})`}
                dot={false}
              />
            </AreaChart>
          </ChartContainer>
        </div>

        {/* 6. Connections */}
        <div className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2 min-w-0">
          {renderHeader(
            t("chart.connections"),
            <div className="flex items-center gap-2.5">
              <span className="text-foreground font-medium">
                TCP {live_data?.connections.tcp ?? "—"}
              </span>
              <span>UDP {live_data?.connections.udp ?? "—"}</span>
            </div>
          )}
          <ChartContainer
            config={{
              connections: { label: "TCP", color: primaryColor },
              connections_udp: { label: "UDP", color: secondaryColor },
            }}
          >
            <LineChart data={chartData} accessibilityLayer margin={chartMargin}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickFormatter={timeFormatter}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                domain={[0, "auto"]}
                tickFormatter={(value) => `${value}`}
                orientation="left"
                type="number"
                tick={{ dx: -8 }}
                mirror
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
              />
              <Line
                dataKey="connections"
                animationDuration={0}
                stroke={primaryColor}
                strokeWidth={2}
                dot={false}
              />
              <Line
                dataKey="connections_udp"
                animationDuration={0}
                stroke={secondaryColor}
                strokeWidth={1.75}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        </div>

        {/* 7. Process (auto Y domain so >100 processes are never clipped) */}
        <div className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2 min-w-0">
          {renderHeader(t("chart.process"), live_data?.process ?? "—")}
          <ChartContainer
            config={{
              process: { label: t("chart.process"), color: primaryColor },
            }}
          >
            <LineChart data={chartData} accessibilityLayer margin={chartMargin}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
              <XAxis
                dataKey="time"
                tickLine={false}
                axisLine={false}
                tickFormatter={timeFormatter}
                interval={0}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                domain={[0, "auto"]}
                tickFormatter={(value) => `${value}`}
                orientation="left"
                type="number"
                tick={{ dx: -8 }}
                mirror
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
              />
              <Line
                dataKey="process"
                animationDuration={0}
                stroke={primaryColor}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        </div>

        {/* 8. GPU Charts (only when node reports GPU sensors) */}
        {live_data?.gpu &&
          live_data.gpu.count > 0 &&
          live_data.gpu.detailed_info?.map((gpu, index) => (
            <div
              key={`gpu-${index}`}
              className="rc-subpanel p-3.5 sm:p-4 flex flex-col gap-2.5 min-w-0 md:col-span-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{`GPU ${index + 1}`}</h3>
                  <p className="text-xs text-muted-foreground truncate">
                    {gpu.name} · {formatBytes(gpu.memory_total)}
                  </p>
                </div>
                <div className="flex items-center gap-4 rc-mono text-xs">
                  <div>
                    <span className="text-muted-foreground mr-1">{t("chart.usage")}</span>
                    <span className="font-bold text-foreground">{gpu.utilization}%</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground mr-1">{t("chart.gpu_memory")}</span>
                    <span className="font-bold text-foreground">
                      {((gpu.memory_used / gpu.memory_total) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground mr-1">{t("nodeCard.temperature")}</span>
                    <span className="font-bold text-foreground">{gpu.temperature}°C</span>
                  </div>
                </div>
              </div>

              <ChartContainer
                config={{
                  gpu_usage: { label: "GPU", color: primaryColor },
                  gpu_memory: { label: t("chart.gpu_memory"), color: secondaryColor },
                  gpu_temp: { label: t("nodeCard.temperature"), color: colors[2] },
                }}
              >
                <AreaChart
                  data={chartData.map((item) => ({
                    time: item.time,
                    gpu_usage: item.gpu_detailed?.[index]?.usage ?? item.gpu_usage ?? 0,
                    gpu_memory: item.gpu_detailed?.[index]?.memory ?? item.gpu_memory ?? 0,
                    gpu_memory_raw:
                      item.gpu_detailed?.[index]?.mem_used ??
                      (gpu.memory_total * (item.gpu_detailed?.[index]?.memory || 0)) / 100,
                    gpu_temp: item.gpu_detailed?.[index]?.temperature ?? 0,
                    client: item.client,
                  }))}
                  accessibilityLayer
                  margin={chartMargin}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.35} />
                  <XAxis
                    dataKey="time"
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={timeFormatter}
                    interval={0}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    orientation="left"
                    type="number"
                    tick={{ dx: -8 }}
                    mirror
                  />
                  <ChartTooltip
                    cursor={false}
                    formatter={(value, name, props) => {
                      if (name === "gpu_temp") return `${value}°C`;
                      if (name === "gpu_usage") return `${Number(value).toFixed(1)}%`;
                      if (name === "gpu_memory") {
                        const percentage = Number(value).toFixed(1);
                        const rawValue = props.payload?.gpu_memory_raw || 0;
                        return `${formatBytes(rawValue)} (${percentage}%)`;
                      }
                      return `${Number(value).toFixed(1)}`;
                    }}
                    content={<ChartTooltipContent labelFormatter={labelFormatter} indicator="dot" />}
                  />
                  <Area
                    dataKey="gpu_usage"
                    animationDuration={0}
                    stroke={primaryColor}
                    fill={primaryColor}
                    fillOpacity={0.22}
                    strokeWidth={2}
                    dot={false}
                  />
                  <Area
                    dataKey="gpu_memory"
                    animationDuration={0}
                    stroke={secondaryColor}
                    fill={secondaryColor}
                    fillOpacity={0.18}
                    strokeWidth={1.75}
                    dot={false}
                  />
                  <Area
                    dataKey="gpu_temp"
                    animationDuration={0}
                    stroke={colors[2]}
                    fill={colors[2]}
                    fillOpacity={0.14}
                    strokeWidth={1.5}
                    dot={false}
                  />
                </AreaChart>
              </ChartContainer>
            </div>
          ))}
      </div>
    </div>
  );
};

export default LoadChart;

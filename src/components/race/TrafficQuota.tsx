"use client";

import { useTranslation } from "react-i18next";
import type { NodeBasicInfo } from "@/contexts/NodeListContext";
import type { Record as LiveRecord } from "@/types/LiveData";
import { formatBytes } from "@/utils/unitHelper";
import {
  getTrafficQuotaPercent,
  getTrafficUsed,
  hasTrafficLimit,
} from "@/utils/trafficQuota";
import { StatusMeter } from "@/components/race/StatusMeter";
import { cn } from "@/lib/utils";

type TrafficQuotaProps = {
  node: NodeBasicInfo;
  rec?: LiveRecord | null;
  /** large: labeled meter; compact: meter only; inline: table cell */
  variant?: "large" | "compact" | "inline";
  /** Show remaining or over-quota summary alongside the mode badge */
  showMode?: boolean;
  className?: string;
};

function getTrafficModeLabel(
  mode: NodeBasicInfo["traffic_limit_type"],
  t: (key: string, options?: { defaultValue?: string }) => string
): string | null {
  switch (mode) {
    case "sum":
      return t("raceControl.trafficModeSum", { defaultValue: "Bidirectional" });
    case "max":
      return t("raceControl.trafficModeMax", { defaultValue: "Max direction" });
    case "min":
      return t("raceControl.trafficModeMin", { defaultValue: "Min direction" });
    case "up":
      return t("raceControl.trafficModeUp", { defaultValue: "Upload only" });
    case "down":
      return t("raceControl.trafficModeDown", { defaultValue: "Download only" });
    default:
      return null;
  }
}

export function TrafficQuota({
  node,
  rec,
  variant = "large",
  showMode = false,
  className,
}: TrafficQuotaProps) {
  const { t, i18n } = useTranslation();
  const isZh = i18n.language?.toLowerCase().startsWith("zh");
  const limited = hasTrafficLimit(node.traffic_limit);
  const totalUp = rec ? Math.max(0, rec.network.totalUp || 0) : null;
  const totalDown = rec ? Math.max(0, rec.network.totalDown || 0) : null;

  if (!limited) {
    if (variant === "inline") {
      return (
        <div
          className={cn("rc-mono text-[10px] text-muted-foreground truncate", className)}
          title={t("raceControl.trafficNoLimit")}
        >
          {totalUp !== null && totalDown !== null
            ? `↑ ${formatBytes(totalUp)} · ↓ ${formatBytes(totalDown)}`
            : t("raceControl.trafficNoLimit")}
        </div>
      );
    }

    return (
      <div className={cn("min-w-0 space-y-1", className)}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="rc-label">{t("raceControl.traffic")}</span>
          <span className="rc-mono text-[10px] text-muted-foreground shrink-0">
            {t("raceControl.trafficNoLimit")}
          </span>
        </div>
        {totalUp !== null && totalDown !== null ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rc-mono text-[10.5px] text-muted-foreground min-w-0">
            <span className="inline-flex items-center gap-1.5 truncate min-w-0">
              <span className="size-1.5 rounded-full bg-[var(--amg-teal)] shrink-0" />
              <span className="truncate">↑ {formatBytes(totalUp)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 truncate min-w-0">
              <span className="size-1.5 rounded-full bg-[#38BDF8] shrink-0" />
              <span className="truncate">↓ {formatBytes(totalDown)}</span>
            </span>
          </div>
        ) : null}
      </div>
    );
  }

  const used =
    totalUp !== null && totalDown !== null
      ? getTrafficUsed(totalUp, totalDown, node.traffic_limit_type)
      : 0;
  const limit = node.traffic_limit;
  const percent = getTrafficQuotaPercent(used, limit);
  const overQuota = used > limit;
  const remaining = Math.max(0, limit - used);
  const detail = `${formatBytes(used)} / ${formatBytes(limit)}`;
  const modeLabel = getTrafficModeLabel(node.traffic_limit_type, t);
  const tooltip = [
    detail,
    modeLabel,
    totalUp !== null && totalDown !== null
      ? `↑ ${formatBytes(totalUp)} · ↓ ${formatBytes(totalDown)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  if (variant === "inline") {
    return (
      <div className={cn("min-w-0 space-y-1", className)} title={tooltip}>
        <StatusMeter value={percent} showValue allowOverflow />
        <div className="rc-mono text-[10px] text-muted-foreground truncate">{detail}</div>
      </div>
    );
  }

  return (
    <div className={cn("min-w-0 space-y-1.5", className)} title={tooltip}>
      <StatusMeter label={t("raceControl.traffic")} value={percent} allowOverflow />
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rc-mono text-[11px] text-muted-foreground">
        <span className="truncate">{detail}</span>
        {modeLabel || showMode ? (
          <span className="inline-flex items-center gap-1.5 shrink-0">
            {modeLabel ? (
              <span className="font-sans rounded-full bg-current/[0.07] px-2 py-0.5 text-[10px] font-medium text-foreground/80">
                {modeLabel}
              </span>
            ) : null}
            {showMode ? (
              <span
                className={cn(
                  "text-[10px]",
                  overQuota ? "text-[var(--amg-crit)] font-medium" : "opacity-80"
                )}
              >
                {overQuota
                  ? isZh
                    ? `超出 ${formatBytes(used - limit)}`
                    : `Over ${formatBytes(used - limit)}`
                  : isZh
                    ? `剩余 ${formatBytes(remaining)}`
                    : `${formatBytes(remaining)} left`}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>
      {totalUp !== null && totalDown !== null ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rc-mono text-[10.5px] text-muted-foreground/85 min-w-0">
          <span className="inline-flex items-center gap-1.5 truncate min-w-0">
            <span className="size-1.5 rounded-full bg-[var(--amg-teal)] shrink-0" />
            <span className="truncate">↑ {formatBytes(totalUp)}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 truncate min-w-0">
            <span className="size-1.5 rounded-full bg-[#38BDF8] shrink-0" />
            <span className="truncate">↓ {formatBytes(totalDown)}</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}

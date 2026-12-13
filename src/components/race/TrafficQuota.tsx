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
  /** Show traffic calculation mode badge (e.g. max direction / bidirectional) */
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

  if (!limited) {
    if (variant === "inline") {
      return (
        <div className={cn("rc-mono text-[10px] text-muted-foreground", className)}>
          {t("raceControl.trafficNoLimit")}
        </div>
      );
    }

    return (
      <div className={cn("min-w-0 space-y-1", className)}>
        <div className="rc-label">{t("raceControl.traffic")}</div>
        <div className="rc-mono text-[10px] text-muted-foreground">
          {t("raceControl.trafficNoLimit")}
        </div>
      </div>
    );
  }

  const used = rec
    ? getTrafficUsed(rec.network.totalUp, rec.network.totalDown, node.traffic_limit_type)
    : 0;
  const limit = node.traffic_limit;
  const percent = getTrafficQuotaPercent(used, limit);
  const remaining = Math.max(0, limit - used);
  const detail = `${formatBytes(used)} / ${formatBytes(limit)}`;
  const modeLabel = showMode ? getTrafficModeLabel(node.traffic_limit_type, t) : null;

  if (variant === "inline") {
    return (
      <div className={cn("min-w-0 space-y-1", className)}>
        <StatusMeter value={percent} showValue />
        <div className="rc-mono text-[10px] text-muted-foreground truncate">{detail}</div>
      </div>
    );
  }

  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <StatusMeter label={t("raceControl.traffic")} value={percent} />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rc-mono text-[11px] text-muted-foreground">
        <span className="truncate">{detail}</span>
        {showMode ? (
          <span className="inline-flex items-center gap-2 shrink-0">
            {modeLabel ? (
              <span className="font-sans rounded-full bg-current/[0.07] px-2 py-0.5 text-[10px] font-medium text-foreground/80">
                {modeLabel}
              </span>
            ) : null}
            <span className="text-[10px] opacity-80">
              {isZh ? `剩余 ${formatBytes(remaining)}` : `${formatBytes(remaining)} left`}
            </span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

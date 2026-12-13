"use client";

import { useMemo, useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNodeList } from "@/contexts/NodeListContext";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useTheme } from "@/contexts/ThemeContext";
import { toast } from "@/components/liquid-glass/glass-toast";
import { buildRemainingValueSnapshot } from "@/lib/remainingValue";
import { expiryTone, formatUptime, pct } from "@/lib/statusTone";
import { formatBytes } from "@/utils/unitHelper";
import { cn } from "@/lib/utils";

type DetailsGridProps = {
  uuid: string;
  gap?: string;
  box?: boolean;
  align?: "start" | "center" | "end";
};

const LONG_TERM_MS = 36500 * 24 * 60 * 60 * 1000;

const StatTile = ({
  title,
  value,
  subValue,
  mono = false,
  action,
}: {
  title: string;
  value: React.ReactNode;
  subValue?: React.ReactNode;
  mono?: boolean;
  action?: React.ReactNode;
}) => (
  <div className="min-w-0 rounded-2xl bg-[var(--amg-subtle-surface)] px-3 py-2.5">
    <div className="flex items-center justify-between gap-2">
      <div className="rc-label">{title}</div>
      {action}
    </div>
    <div
      className={cn(
        "mt-1 text-xs sm:text-[13px] font-semibold text-foreground break-words",
        mono && "rc-mono"
      )}
    >
      {value}
    </div>
    {subValue ? (
      <div className="rc-mono text-[11px] text-muted-foreground mt-0.5 break-all">
        {subValue}
      </div>
    ) : null}
  </div>
);

export const DetailsGrid = ({ uuid }: DetailsGridProps) => {
  const { t, i18n } = useTranslation();
  const { nodeList } = useNodeList();
  const { live_data } = useLiveData();
  const { guestDisplay } = useTheme();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const node = nodeList?.find((n) => n.uuid === uuid);
  const data = live_data?.data.data[uuid ?? ""];
  const unknown = t("raceControl.unknown");
  const locale = i18n.language?.replace("_", "-") || "zh-CN";

  const copyValue = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(t("raceControl.copied", { defaultValue: "Copied" }));
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      /* clipboard blocked */
    }
  };

  const hasRealGpu = Boolean(
    node?.gpu_name && node.gpu_name.trim() && node.gpu_name.trim().toLowerCase() !== "none"
  );

  const billingDetails = useMemo(() => {
    if (!node) return null;
    if (!guestDisplay.showPrice && !guestDisplay.showExpiredAt) return null;

    const snapshot = buildRemainingValueSnapshot([node]);
    const calc = snapshot.active[0] ?? snapshot.expired[0] ?? null;

    const expTs = node.expired_at ? Date.parse(node.expired_at) : NaN;
    const isLongTerm = Number.isFinite(expTs) && expTs - Date.now() > LONG_TERM_MS;
    const remainingDays =
      Number.isFinite(expTs) && !isLongTerm
        ? Math.ceil((expTs - Date.now()) / (1000 * 60 * 60 * 24))
        : null;

    const hasPrice = guestDisplay.showPrice && Number.isFinite(node.price) && node.price !== 0;
    const hasExpiry = guestDisplay.showExpiredAt && Number.isFinite(expTs);

    if (!hasPrice && !hasExpiry) return null;

    const currency = (node.currency || "").trim() || "¥";
    const priceLabel =
      node.price === -1
        ? t("nodeCard.free", { defaultValue: "Free" })
        : node.billing_cycle === -1
          ? `${currency}${node.price} · ${t("remainingValue.billingCycle.once", { defaultValue: "One-time" })}`
          : node.billing_cycle > 0
            ? `${currency}${node.price} / ${t("remainingValue.billingCycle.days", {
                count: node.billing_cycle,
                defaultValue: "{{count}}d",
              })}`
            : `${currency}${node.price}`;

    const expiryDate = isLongTerm
      ? t("raceControl.longTerm", { defaultValue: "Long-term" })
      : Number.isFinite(expTs)
        ? new Intl.DateTimeFormat(locale, {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date(expTs))
        : "—";

    return {
      hasPrice,
      hasExpiry,
      priceLabel,
      expiryDate,
      isLongTerm,
      remainingDays,
      tone: expiryTone(node.expired_at),
      monthlyCost:
        calc && calc.monthlyCostOriginal > 0
          ? `${calc.currencySymbol || currency}${calc.monthlyCostOriginal.toFixed(2)}`
          : null,
      remainingValue:
        calc && calc.status === "active" && !calc.isLongTerm && calc.remainingValueOriginal > 0
          ? `${calc.currencySymbol || currency}${calc.remainingValueOriginal.toFixed(2)}`
          : null,
      autoRenewal: Boolean(node.auto_renewal),
    };
  }, [guestDisplay.showExpiredAt, guestDisplay.showPrice, locale, node, t]);

  const cpuSub =
    typeof node?.cpu_cores === "number"
      ? node.cpu_physical_cores && node.cpu_physical_cores > 0
        ? t("raceControl.physicalCores", {
            vcpu: node.cpu_cores,
            phys: node.cpu_physical_cores,
            defaultValue: `${node.cpu_cores} vCPU · ${node.cpu_physical_cores} Phys`,
          })
        : t("raceControl.cores", { count: node.cpu_cores })
      : unknown;

  const swapTotal = node?.swap_total || 0;
  const swapUsed = data?.swap?.used || 0;
  const swapPct = swapTotal > 0 ? pct(swapUsed, swapTotal) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-2.5 w-full">
      <StatTile
        title={t("raceControl.cpu")}
        value={node?.cpu_name || unknown}
        subValue={cpuSub}
      />

      <StatTile
        title={t("nodeCard.os")}
        value={node?.os || unknown}
        subValue={
          node?.kernel_version
            ? `${t("nodeCard.kernelVersion")}: ${node.kernel_version}`
            : undefined
        }
      />

      <div className="grid grid-cols-2 gap-2.5">
        <StatTile title={t("nodeCard.arch")} value={node?.arch || unknown} mono />
        <StatTile
          title={t("nodeCard.virtualization")}
          value={node?.virtualization || unknown}
          mono
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <StatTile
          title={t("nodeCard.ram")}
          value={formatBytes(node?.mem_total || 0)}
          subValue={
            data && node?.mem_total
              ? `${formatBytes(data.ram.used)} (${Math.round(pct(data.ram.used, node.mem_total))}%)`
              : undefined
          }
          mono
        />
        <StatTile
          title={t("nodeCard.swap")}
          value={
            swapTotal > 0
              ? formatBytes(swapTotal)
              : t("raceControl.swapDisabled", { defaultValue: "Disabled" })
          }
          subValue={
            swapTotal > 0 && data
              ? `${formatBytes(swapUsed)} (${Math.round(swapPct)}%)`
              : undefined
          }
          mono={swapTotal > 0}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <StatTile
          title={t("nodeCard.disk")}
          value={formatBytes(node?.disk_total || 0)}
          subValue={
            data && node?.disk_total
              ? `${formatBytes(data.disk.used)} (${Math.round(pct(data.disk.used, node.disk_total))}%)`
              : undefined
          }
          mono
        />
        <StatTile
          title={t("nodeCard.uptime")}
          value={data?.uptime ? formatUptime(data.uptime) : "—"}
          mono
        />
      </div>

      {hasRealGpu ? <StatTile title="GPU" value={node!.gpu_name} /> : null}

      {guestDisplay.showNodeIp && (node?.ipv4 || node?.ipv6) ? (
        <div className="space-y-2.5">
          {node.ipv4 ? (
            <StatTile
              title="IPv4"
              value={node.ipv4}
              mono
              action={
                <button
                  type="button"
                  onClick={() => void copyValue("ipv4", node.ipv4!)}
                  className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Copy IPv4"
                >
                  {copiedKey === "ipv4" ? (
                    <Check className="size-3.5 text-[var(--amg-ok)]" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              }
            />
          ) : null}
          {node.ipv6 ? (
            <StatTile
              title="IPv6"
              value={node.ipv6}
              mono
              action={
                <button
                  type="button"
                  onClick={() => void copyValue("ipv6", node.ipv6!)}
                  className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Copy IPv6"
                >
                  {copiedKey === "ipv6" ? (
                    <Check className="size-3.5 text-[var(--amg-ok)]" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              }
            />
          ) : null}
        </div>
      ) : null}

      {billingDetails ? (
        <div className="rounded-2xl bg-[var(--amg-subtle-surface)] px-3 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="rc-label">
              {t("raceControl.billingSummary", { defaultValue: "Billing" })}
            </span>
            {billingDetails.autoRenewal ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--amg-teal)]/14 px-2 py-0.5 text-[10px] font-medium text-[var(--amg-teal)]">
                <RefreshCw className="size-2.5" />
                {t("raceControl.autoRenewal", { defaultValue: "Auto-renew" })}
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            {billingDetails.hasPrice ? (
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">
                  {t("nodeCard.price", { defaultValue: "Price" })}
                </div>
                <div className="rc-mono font-semibold text-foreground truncate">
                  {billingDetails.priceLabel}
                </div>
              </div>
            ) : null}

            {billingDetails.hasExpiry ? (
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">
                  {t("nodeCard.expiredAt", { defaultValue: "Expires" })}
                </div>
                <div
                  className={cn(
                    "rc-mono font-semibold truncate",
                    billingDetails.tone === "crit"
                      ? "text-[var(--amg-crit)]"
                      : billingDetails.tone === "warn"
                        ? "text-[var(--amg-warn)]"
                        : "text-foreground"
                  )}
                >
                  {billingDetails.expiryDate}
                </div>
                {billingDetails.remainingDays !== null && billingDetails.remainingDays > 0 ? (
                  <div className="rc-mono text-[10px] text-muted-foreground">
                    {t("raceControl.remainingDays", {
                      days: billingDetails.remainingDays,
                      defaultValue: `${billingDetails.remainingDays}d left`,
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}

            {billingDetails.monthlyCost ? (
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">
                  {t("raceControl.monthlyCost", { defaultValue: "Monthly" })}
                </div>
                <div className="rc-mono font-semibold text-foreground">
                  {billingDetails.monthlyCost}
                </div>
              </div>
            ) : null}

            {billingDetails.remainingValue ? (
              <div className="min-w-0">
                <div className="text-[10px] text-muted-foreground">
                  {t("raceControl.remainingValue", { defaultValue: "Est. Value" })}
                </div>
                <div className="rc-mono font-semibold text-[var(--amg-teal)]">
                  {billingDetails.remainingValue}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2.5">
        {node?.created_at ? (
          <StatTile
            title={t("raceControl.createdAt", { defaultValue: "Added" })}
            value={new Date(node.created_at).toLocaleDateString(locale)}
            mono
          />
        ) : null}
        {node?.version ? (
          <StatTile
            title={t("raceControl.agentVersion", { defaultValue: "Agent" })}
            value={node.version}
            mono
          />
        ) : null}
        {node?.group ? (
          <StatTile
            title={t("raceControl.nodeGroup", { defaultValue: "Group" })}
            value={node.group}
          />
        ) : null}
        <StatTile
          title={t("raceControl.nodeId", { defaultValue: "Node ID" })}
          value={uuid.slice(0, 8)}
          mono
          action={
            <button
              type="button"
              onClick={() => void copyValue("uuid", uuid)}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Copy node UUID"
            >
              {copiedKey === "uuid" ? (
                <Check className="size-3.5 text-[var(--amg-ok)]" />
              ) : (
                <Copy className="size-3.5" />
              )}
            </button>
          }
        />
      </div>

      <StatTile
        title={t("nodeCard.last_updated")}
        value={
          data?.updated_at || node?.updated_at
            ? new Date(data?.updated_at || node!.updated_at).toLocaleString(locale)
            : "—"
        }
        mono
      />
    </div>
  );
};

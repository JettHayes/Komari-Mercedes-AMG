"use client";

import { cn } from "@/lib/utils";
import { usageTone, toneClass, type StatusTone } from "@/lib/statusTone";

export function StatusMeter({
  value,
  label,
  className,
  showValue = true,
  allowOverflow = false,
}: {
  value: number;
  label?: string;
  className?: string;
  showValue?: boolean;
  allowOverflow?: boolean;
}) {
  const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
  const barPct = Math.min(100, safeValue);
  const displayPct = allowOverflow ? safeValue : barPct;
  const tone: StatusTone = usageTone(displayPct);

  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <div className="flex items-baseline justify-between gap-2">
        {label ? <span className="rc-label">{label}</span> : <span />}
        {showValue ? (
          <span className={cn("rc-mono text-xs font-medium", toneClass(tone))}>
            {Math.round(displayPct)}%
          </span>
        ) : null}
      </div>
      <div className="rc-meter" data-tone={tone === "ok" ? undefined : tone}>
        <span style={{ transform: `scaleX(${barPct / 100})` }} />
      </div>
    </div>
  );
}

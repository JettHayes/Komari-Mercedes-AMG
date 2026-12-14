import type { NodeBasicInfo } from "@/contexts/NodeListContext";

export type TrafficLimitType = NodeBasicInfo["traffic_limit_type"];

/** Bytes counted toward the node traffic quota, matching Komari admin limit types. */
export function getTrafficUsed(
  totalUp: number,
  totalDown: number,
  type?: TrafficLimitType,
): number {
  const up = Number.isFinite(totalUp) ? Math.max(0, totalUp) : 0;
  const down = Number.isFinite(totalDown) ? Math.max(0, totalDown) : 0;
  switch (type) {
    case "up":
      return up;
    case "down":
      return down;
    case "max":
      return Math.max(up, down);
    case "min":
      return Math.min(up, down);
    case "sum":
    default:
      return up + down;
  }
}

/** Quota usage percentage (unclamped above 100% so over-quota alerts stay accurate). */
export function getTrafficQuotaPercent(used: number, limit: number): number {
  if (!Number.isFinite(limit) || limit <= 0) return 0;
  if (!Number.isFinite(used) || used <= 0) return 0;
  return (used / limit) * 100;
}

export function hasTrafficLimit(limit: number | undefined | null): boolean {
  return typeof limit === "number" && Number.isFinite(limit) && limit > 0;
}

"use client";

import { Suspense, useState } from "react";
import { ChevronDown, Globe2 } from "lucide-react";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useNodeList } from "@/contexts/NodeListContext";
import { useTheme } from "@/contexts/ThemeContext";
import { useStatusCardsVisibility } from "@/hooks/useStatusCardsVisibility";
import { useMounted } from "@/hooks/useMounted";
import Loading from "@/components/loading";
import RaceGlobe from "@/components/race/RaceGlobe";
import NodeFleet from "@/components/race/NodeFleet";
import {
  AlertPanel,
  FleetKpiBar,
  RaceClock,
  RegionOverview,
  SpeedTrend,
  useFleetAlerts,
} from "@/components/race/OverviewModules";
import { useTranslation } from "react-i18next";

export default function DashboardContent() {
  const mounted = useMounted();
  const { t } = useTranslation();
  const { live_data } = useLiveData();
  const { isThemeLoaded } = useTheme();
  const { nodeList, isLoading, error } = useNodeList();
  const [modules] = useStatusCardsVisibility();
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [mobileGlobeOpen, setMobileGlobeOpen] = useState(true);

  const nodes = nodeList ?? [];
  const liveData = live_data?.data ?? { online: [], data: {} };
  const alerts = useFleetAlerts(nodes, liveData);

  if (isLoading) return <Loading />;
  if (error) {
    return (
      <div className="mx-auto max-w-[1440px] px-3 sm:px-5">
        <div className="rc-panel p-6 text-sm font-medium text-[var(--amg-crit)]">
          {t("common.error", { defaultValue: "Error" })}: {error}
        </div>
      </div>
    );
  }

  const showGlobe = mounted && isThemeLoaded && modules.map;
  const secondaryWidgets = [
    modules.alerts ? { key: "alerts", priority: alerts.length > 0 ? 0 : 2, node: <AlertPanel nodes={nodes} liveData={liveData} /> } : null,
    modules.clock ? { key: "clock", priority: 1, node: <RaceClock /> } : null,
    modules.speedTrend ? { key: "speedTrend", priority: 3, node: <SpeedTrend liveData={liveData} /> } : null,
    modules.region
      ? {
          key: "region",
          priority: 4,
          node: (
            <RegionOverview
              nodes={nodes}
              liveData={liveData}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
            />
          ),
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const mobileOrderedWidgets = [...secondaryWidgets].sort((a, b) => a.priority - b.priority);
  const hasRightStack = modules.fleetKpi || secondaryWidgets.length > 0;

  return (
    <div className="mx-auto max-w-[1440px] px-3 sm:px-5 space-y-5">
      {/* ====================================================================
          TIER 1: DESKTOP & TABLET LANDSCAPE (lg+ >= 1024px)
          Asymmetric Spatial Bento Command Deck — Globe left, Telemetry right
         ==================================================================== */}
      {showGlobe || hasRightStack ? (
        <section className="hidden lg:grid lg:grid-cols-12 gap-4 items-stretch">
          {showGlobe ? (
            <div
              className={
                hasRightStack
                  ? "lg:col-span-6 xl:col-span-7 rc-panel rc-reveal overflow-hidden"
                  : "lg:col-span-12 rc-panel rc-reveal overflow-hidden"
              }
            >
              <RaceGlobe nodes={nodes} liveData={liveData} />
            </div>
          ) : null}

          {hasRightStack ? (
            <div
              className={
                showGlobe
                  ? "lg:col-span-6 xl:col-span-5 flex flex-col gap-4 min-h-0"
                  : "lg:col-span-12 flex flex-col gap-4"
              }
            >
              {modules.fleetKpi ? (
                <div className="rc-reveal rc-delay-1">
                  <FleetKpiBar nodes={nodes} liveData={liveData} compact={showGlobe} />
                </div>
              ) : null}

              {secondaryWidgets.length > 0 ? (
                <div
                  className={
                    showGlobe
                      ? "grid flex-1 grid-cols-2 gap-4 auto-rows-fr"
                      : "grid grid-cols-2 xl:grid-cols-4 gap-4"
                  }
                >
                  {secondaryWidgets.map((w, idx) => (
                    <div
                      key={w.key}
                      className={`min-h-0 rc-reveal rc-delay-${Math.min(idx + 2, 5)}`}
                    >
                      {w.node}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* ====================================================================
          TIER 2: TABLET PORTRAIT (md: 768px - 1023px)
          KPI strip -> Centered Globe -> Balanced 2x2 Bento Grid
         ==================================================================== */}
      {showGlobe || hasRightStack ? (
        <section className="hidden md:flex lg:hidden flex-col gap-4">
          {modules.fleetKpi ? (
            <div className="rc-reveal">
              <FleetKpiBar nodes={nodes} liveData={liveData} />
            </div>
          ) : null}
          {showGlobe ? (
            <div className="rc-panel rc-reveal rc-delay-1 overflow-hidden">
              <RaceGlobe nodes={nodes} liveData={liveData} />
            </div>
          ) : null}
          {secondaryWidgets.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {secondaryWidgets.map((w, idx) => (
                <div
                  key={w.key}
                  className={`min-h-0 rc-reveal rc-delay-${Math.min(idx + 2, 5)}`}
                >
                  {w.node}
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* ====================================================================
          TIER 3: MOBILE (< 768px)
          KPI first -> Horizontal snap rail -> Collapsible Globe -> Fleet fast
         ==================================================================== */}
      {showGlobe || hasRightStack ? (
        <section className="flex md:hidden flex-col gap-3">
          {modules.fleetKpi ? (
            <div className="rc-reveal">
              <FleetKpiBar nodes={nodes} liveData={liveData} compact />
            </div>
          ) : null}

          {mobileOrderedWidgets.length > 0 ? (
            <div className="rc-snap-row rc-reveal rc-delay-1" aria-label={t("raceControl.overviewModules")}>
              {mobileOrderedWidgets.map((w) => (
                <div key={w.key} className="rc-snap-item">
                  {w.node}
                </div>
              ))}
            </div>
          ) : null}

          {showGlobe ? (
            <div className="rc-panel rc-reveal rc-delay-2 overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileGlobeOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer rc-touch-target"
                aria-expanded={mobileGlobeOpen}
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Globe2 className="size-4 text-[var(--amg-teal)]" />
                  {t("mapView.title", { defaultValue: "Global Distribution" })}
                </span>
                <ChevronDown
                  className="size-4 text-muted-foreground rc-chevron"
                  data-open={mobileGlobeOpen ? "true" : undefined}
                />
              </button>
              <div className="rc-collapse" data-open={mobileGlobeOpen ? "true" : undefined}>
                <div className="rc-collapse__inner border-t border-[var(--amg-glass-border)]">
                  <RaceGlobe nodes={nodes} liveData={liveData} compactHeader />
                </div>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* ====================================================================
          NODE FLEET ARRAY (3 Responsive Views + Liquid Glass Command Bar)
         ==================================================================== */}
      <div className="rc-reveal-fade rc-delay-2">
        <Suspense
          fallback={
            <div className="rc-panel p-6 text-sm text-muted-foreground">
              {t("raceControl.loadingTower")}
            </div>
          }
        >
          <NodeFleet
            nodes={nodes}
            liveData={liveData}
            selectedRegion={selectedRegion}
            onClearRegion={() => setSelectedRegion(null)}
          />
        </Suspense>
      </div>
    </div>
  );
}

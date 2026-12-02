"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Info, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchDashboardJson } from "@/lib/client-fetch";
import { MANAGER_SPVS, getManagerSpv } from "@/lib/manager-spvs";
import {
  hubTargetsFor,
  targetLevel,
  type TargetLevel,
} from "@/lib/hub-targets";
import {
  MANAGER_EAST_JABO_HUBS,
  getQueryHubId,
  hubIdentityMatches,
  type ManagerHubConfig,
} from "@/lib/manager-east-jabo-hubs";

/* ---------- Config ---------- */

// Each cycle refetches every hub, so the interval is a trade-off between
// upstream/DB cost and how far the card can drift from the hub detail page
// (which refetches every 3 minutes).
const MANAGER_POLL_INTERVAL_MS = 5 * 60 * 1000;
const TICK_MS = 30 * 1000;
const CONCURRENCY = 3;

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const ACTIVE_START_HOUR = 7;
const ACTIVE_END_HOUR = 23;

/* ---------- Types ---------- */

type SummaryPayload = {
  hub_id?: number | string;
  hub_name?: string;
  today_volume?: number;
  just_arrived?: number;
  backlog?: number;
  delivered?: number;
  delivered_percentage?: number;
  ongoing_delivery?: number;
  ftd?: number;
  ready_to_return?: number;
  fresh_c1?: number;
  fresh_c2?: number;
  fresh_success?: number;
  delivered_just_arrived?: number;
  delivered_before_12?: number;
  sd_before_12?: number;
  clean_floor_c1?: { value?: number };
  clean_floor?: { value?: number };
  pending_48h_pct?: number;
  cod_fd?: number;
  urgent_pct?: number;
  dedicated_avg_delivered?: number;
  dedicated_total_delivered?: number;
  dedicated_actual?: number;
  ops_productivity?: number;
  fetched_at?: string;
};

type HubState = {
  hub: ManagerHubConfig;
  loading: boolean;
  data: SummaryPayload | null;
  error: string | null;
};

/* ---------- Helpers ---------- */

function wibHour(now: number) {
  return new Date(now + WIB_OFFSET_MS).getUTCHours();
}

const activeWindow = (now: number) => wibHour(now) >= ACTIVE_START_HOUR && wibHour(now) <= ACTIVE_END_HOUR;

const WIB_TIME = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });

function wibTime(iso?: string | null) {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? WIB_TIME.format(new Date(ms)) : null;
}

const finite = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;

const int = (v: unknown) => {
  const n = finite(v);
  return n == null ? "-" : new Intl.NumberFormat("id-ID").format(Math.round(n));
};
const pct = (v: unknown) => {
  const n = finite(v);
  return n == null ? "-" : `${n.toFixed(2)}%`;
};

/** One hub's KPI values. `null` means "not available", never zero. */
type HubKpi = {
  volumeOverall: number | null;
  volumeFresh: number | null;
  prodDedicated: number | null;
  prodOps: number | null;
  cleanFloor: number | null;
  sd12: number | null;
  freshSd: number | null;
  sdOverall: number | null;
  sdUrgent: number | null;
  pending48: number | null;
  codFd: number | null;
};

/**
 * Per-hub KPI numbers, shared by the hub card and the SPV summary so the two can
 * never disagree. Derived values (Fresh SD, Prod. Dedicated) use the same
 * formula the hub card already showed.
 */
function hubKpi(data: SummaryPayload | null | undefined): HubKpi {
  if (!data) {
    return {
      volumeOverall: null,
      volumeFresh: null,
      prodDedicated: null,
      prodOps: null,
      cleanFloor: null,
      sd12: null,
      freshSd: null,
      sdOverall: null,
      sdUrgent: null,
      pending48: null,
      codFd: null,
    };
  }

  const c1 = finite(data.fresh_c1);
  const c2 = finite(data.fresh_c2);
  const justArrived = finite(data.just_arrived);
  const deliveredFresh = finite(data.delivered_just_arrived);
  const dedicatedActual = finite(data.dedicated_actual);
  const dedicatedDelivered = finite(data.dedicated_total_delivered);

  return {
    volumeOverall: finite(data.today_volume),
    // Same field the hub detail page prints as VOLUME FRESH (C1 + C2 upstream).
    volumeFresh: finite(data.just_arrived) ?? (c1 == null && c2 == null ? null : (c1 ?? 0) + (c2 ?? 0)),
    // Average packages delivered per dedicated driver, exactly the number the
    // SPV Afif page shows ("Dedicated Avg Del"). Falls back to the same division
    // only when the backend field is missing.
    prodDedicated:
      finite(data.dedicated_avg_delivered) ??
      (dedicatedActual != null && dedicatedActual > 0 && dedicatedDelivered != null
        ? dedicatedDelivered / dedicatedActual
        : null),
    prodOps: finite(data.ops_productivity),
    // Detail page shows Clean Floor C1; falling back to the overall value made
    // the card disagree with it, so the fallback is gone.
    cleanFloor: finite(data.clean_floor_c1?.value),
    sd12: finite(data.sd_before_12),
    // Fresh SD covers every fresh package today (C1 + C2), so the denominator is
    // just_arrived (= fresh_c1 + fresh_c2), never C1 alone. Prefers the backend's
    // fresh_success, the same number the SPV Afif page prints.
    freshSd:
      finite(data.fresh_success) ??
      (justArrived != null && justArrived > 0 && deliveredFresh != null
        ? (deliveredFresh / justArrived) * 100
        : null),
    sdOverall: finite(data.delivered_percentage),
    sdUrgent: finite(data.urgent_pct),
    pending48: finite(data.pending_48h_pct),
    codFd: finite(data.cod_fd),
  };
}

type KpiSummary = HubKpi & {
  loaded: number;
  total: number;
  fetchedAt: string | null;
};

/**
 * Summary for the opened SPV.
 *
 * Volumes (Overall, Fresh) are added up across the SPV's hubs. Every other KPI
 * is a plain mean of the printed per-hub numbers. A hub whose value is
 * unavailable is left out of that field (never counted as 0), so a partially
 * loaded SPV does not drag the figure down.
 */
function summarize(list: HubState[]): KpiSummary {
  const loaded = list.filter((item) => item.data);
  const rows = loaded.map((item) => hubKpi(item.data));

  const total = (pick: (k: HubKpi) => number | null) => {
    const values = rows.map(pick).filter((v): v is number => v != null);
    if (!values.length) return null;
    return values.reduce((a, b) => a + b, 0);
  };

  const mean = (pick: (k: HubKpi) => number | null) => {
    const values = rows.map(pick).filter((v): v is number => v != null);
    if (!values.length) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
  };

  return {
    // Volumes are the whole SPV's volume (sum of hubs), never an average.
    volumeOverall: total((k) => k.volumeOverall),
    volumeFresh: total((k) => k.volumeFresh),
    prodDedicated: mean((k) => k.prodDedicated),
    prodOps: mean((k) => k.prodOps),
    cleanFloor: mean((k) => k.cleanFloor),
    sd12: mean((k) => k.sd12),
    freshSd: mean((k) => k.freshSd),
    sdOverall: mean((k) => k.sdOverall),
    sdUrgent: mean((k) => k.sdUrgent),
    pending48: mean((k) => k.pending48),
    codFd: mean((k) => k.codFd),
    loaded: loaded.length,
    total: list.length,
    fetchedAt:
      loaded
        .map((item) => item.data?.fetched_at)
        .filter((v): v is string => Boolean(v))
        .sort()
        .pop() ?? null,
  };
}

async function fetchHubSummary(hub: ManagerHubConfig): Promise<HubState> {
  // Without a verified TMS hub id we do not call HMS at all: a facility id is a
  // different identifier and the summary API rejects it, which would surface as a
  // misleading "unavailable" instead of the real reason.
  if (!hub.hmsHubId) {
    return {
      hub,
      loading: false,
      data: null,
      error: `hub id TMS belum terverifikasi (facility ${hub.facilityId})`,
    };
  }
  try {
    const response = await fetchDashboardJson<any>(`/api/hms/summary?public=1&hubId=${hub.hmsHubId}`);
    if (!response?.success || !response?.summary) {
      const message = response?.message || response?.detail || response?.error || "HMS summary returned no data";
      throw new Error(String(message));
    }
    const data = (response.summary ?? response) as SummaryPayload;
    // Never show numbers that belong to a different hub.
    if (!hubIdentityMatches(hub, data.hub_name)) {
      throw new Error(`hub mismatch (HMS returned "${data.hub_name ?? "unknown"}")`);
    }
    return { hub, loading: false, data, error: null };
  } catch (error: any) {
    return { hub, loading: false, data: null, error: error?.message || "Failed to load HMS summary" };
  }
}

/* ---------- Page ---------- */

export default function ManagerEastJaboView() {
  const [selectedSpv, setSelectedSpv] = useState<string>(MANAGER_SPVS[0]?.slug ?? "all");
  const [states, setStates] = useState<HubState[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(Date.now());
  const requestIdRef = useRef(0);

  const activeSpv = selectedSpv === "all" ? null : getManagerSpv(selectedSpv);
  const activeHubs = activeSpv ? activeSpv.hubs : MANAGER_EAST_JABO_HUBS;

  // Only the opened SPV is fetched. The summary below is the average of exactly
  // these hubs, so an unopened SPV costs nothing.
  const loadAll = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setRefreshing(true);

    const results: HubState[] = [];
    for (let i = 0; i < activeHubs.length; i += CONCURRENCY) {
      const batch = activeHubs.slice(i, i + CONCURRENCY);
      results.push(...(await Promise.all(batch.map(fetchHubSummary))));
      if (requestIdRef.current !== requestId) return;
    }
    setStates(results);
    setRefreshing(false);
  }, [activeHubs]);

  useEffect(() => {
    setStates(activeHubs.map((hub) => ({ hub, loading: true, data: null, error: null })));
    loadAll();
  }, [selectedSpv]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => {
      requestIdRef.current += 1;
      window.clearInterval(tick);
    };
  }, []);

  const active = activeWindow(now);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(loadAll, MANAGER_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active, loadAll]);

  // Coming back to the tab should show numbers as fresh as the hub detail page,
  // instead of waiting for the next interval tick.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && activeWindow(Date.now())) {
        loadAll();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [loadAll]);

  const summary = useMemo(() => summarize(states), [states]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-20">
        <div className="w-full px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base md:text-xl font-bold text-gray-900">
              Manager: East Jabodetabek | {MANAGER_EAST_JABO_HUBS.length} hub coverage
            </h1>
            <p className="text-[11px] text-gray-500">
              Data dan rumus sama dengan dashboard SPV | auto-refresh {Math.round(MANAGER_POLL_INTERVAL_MS / 60000)} menit
              {active ? "" : " (berhenti di luar 07:00-23:59 WIB)"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-600"
              }`}
            >
              {active ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              {active ? "Jam operasional" : "Di luar jam operasional"}
            </span>
            <Button variant="outline" size="sm" onClick={loadAll} disabled={refreshing}>
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>
      </header>

      <main className="w-full px-4 md:px-6 py-5 space-y-5">
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {MANAGER_SPVS.map((spv) => (
            <button
              key={spv.slug}
              type="button"
              onClick={() => setSelectedSpv(spv.slug)}
              className={`text-left rounded-lg border px-4 py-3 bg-white shadow-sm transition ${
                selectedSpv === spv.slug ? "border-blue-500 ring-1 ring-blue-200" : "hover:border-gray-300"
              }`}
            >
              <p className="text-[10px] font-bold text-gray-500 tracking-wide">SPV</p>
              <p className="text-sm font-bold text-gray-900 mt-1">{spv.name}</p>
              <p className="text-[11px] text-gray-500 mt-1">{spv.hubs.length} hub</p>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelectedSpv("all")}
            className={`text-left rounded-lg border px-4 py-3 bg-white shadow-sm transition ${
              selectedSpv === "all" ? "border-blue-500 ring-1 ring-blue-200" : "hover:border-gray-300"
            }`}
          >
            <p className="text-[10px] font-bold text-gray-500 tracking-wide">SEMUA</p>
            <p className="text-sm font-bold text-gray-900 mt-1">East Jabodetabek</p>
            <p className="text-[11px] text-gray-500 mt-1">{MANAGER_EAST_JABO_HUBS.length} hub</p>
          </button>
        </section>

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">
            Summary KPI — {activeSpv ? activeSpv.name : "East Jabodetabek"}
          </h2>
          <span className="text-[11px] text-gray-500">
            {summary.loaded}/{summary.total} hub · volume = total SPV, KPI = rata-rata hub
            {summary.fetchedAt ? ` · data terakhir ${wibTime(summary.fetchedAt)} WIB` : ""}
          </span>
        </div>

        <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="p-4 border-b md:border-b-0 md:border-r bg-gray-50/60">
              <p className="text-[10px] font-bold text-gray-500 tracking-wide">VOLUME OVERALL</p>
              <p className="text-3xl font-bold text-gray-900 mt-0.5">{int(summary.volumeOverall)}</p>

              <p className="text-[10px] font-bold text-gray-500 tracking-wide mt-3">VOLUME FRESH</p>
              <p className="text-2xl font-bold text-blue-700 mt-0.5">{int(summary.volumeFresh)}</p>

              <div className="mt-3 space-y-2">
                <MetricRow label="Prod. Dedicated" value={int(summary.prodDedicated)} />
                <MetricRow label="Prod. Ops" value={int(summary.prodOps)} />
              </div>
            </div>

            <div className="p-4">
              <p className="text-[10px] font-bold text-gray-500 tracking-wide mb-2">METRICS KPI</p>
              <div className="space-y-1.5">
                {[
                  { label: "Clean Floor", value: pct(summary.cleanFloor) },
                  { label: "SD 12", value: pct(summary.sd12) },
                  { label: "Fresh SD", value: pct(summary.freshSd) },
                  { label: "SD Overall", value: pct(summary.sdOverall) },
                  { label: "SD Urgent", value: pct(summary.sdUrgent) },
                  { label: "Pending 48 Hour", value: pct(summary.pending48) },
                  { label: "COD FD", value: pct(summary.codFd) },
                ].map((kpi) => (
                  <div key={kpi.label} className="flex items-center justify-between text-[12px]">
                    <span className="text-gray-600">{kpi.label}</span>
                    {/* SPV average has no single target, so it stays uncoloured. */}
                    <span className="font-semibold text-gray-900">{kpi.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">
            Hub level achievement — {activeSpv ? activeSpv.name : "East Jabodetabek"}
          </h2>
          <span className="text-[11px] text-gray-500">{states.length} hub</span>
        </div>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {states.map(({ hub, data, error, loading }) => (
            <HubCard key={hub.slug} hub={hub} data={data} error={error} loading={loading} />
          ))}
        </section>

        <p className="text-[10px] text-gray-500">
          Angka SPV adalah rata-rata nilai KPI tiap hub, hub tanpa data tidak dihitung (bukan nol). SD 12 memakai
          denominator Fresh C1 yang dikunci pukul 08:00 WIB; sebelum cutoff angkanya masih sementara.
        </p>

        {states.length === 0 && (
          <div className="bg-white border rounded-lg p-6 text-center text-[12px] text-gray-500">
            <Info className="h-4 w-4 inline mr-1" /> Pilih SPV untuk melihat coverage.
          </div>
        )}

        <p className="text-center text-[10px] text-gray-400 pb-4">
          Manager East Jabodetabek | {MANAGER_EAST_JABO_HUBS.length} hub (Ciracas tertulis dua kali, dihitung sekali) |
          cluster Jabodetabek - East
        </p>
      </main>
    </div>
  );
}

/* ---------- Hub card: left volume, right KPI ---------- */

// Four bands from the scorecard targets, applied to the number only so the card
// layout stays as it was: green achieve, gold medium, orange low, red no achieve.
const TARGET_STYLE: Record<TargetLevel, string> = {
  achieve: "text-[#15803D]",
  medium: "text-[#CA8A04]",
  low: "text-[#EA580C]",
  none: "text-[#DC2626]",
};

function scoreClass(level: TargetLevel | null) {
  const base = "text-[11px] font-semibold";
  // No target for this hub/metric: keep the value plain instead of guessing a band.
  return level ? `${base} ${TARGET_STYLE[level]}` : `${base} text-gray-900`;
}

function HubCard({
  hub,
  data,
  error,
  loading,
}: {
  hub: ManagerHubConfig;
  data: SummaryPayload | null;
  error: string | null;
  loading: boolean;
}) {
  // Same numbers the SPV summary averages, so hub and summary always agree.
  const kpi = hubKpi(data);
  const targets = hubTargetsFor(hub.name);

  // Colours come from this hub's own scorecard thresholds; the value itself is
  // unchanged, only its band is shown.
  const kpis: { label: string; value: string; level: TargetLevel | null }[] = [
    { label: "Clean Floor", value: pct(kpi.cleanFloor), level: targetLevel(kpi.cleanFloor, targets?.cleanFloor) },
    { label: "SD 12", value: pct(kpi.sd12), level: targetLevel(kpi.sd12, targets?.sd12) },
    { label: "Fresh SD", value: pct(kpi.freshSd), level: targetLevel(kpi.freshSd, targets?.freshSd) },
    { label: "SD Overall", value: pct(kpi.sdOverall), level: null },
    { label: "SD Urgent", value: pct(kpi.sdUrgent), level: null },
    { label: "Pending 48 Hour", value: pct(kpi.pending48), level: targetLevel(kpi.pending48, targets?.pending48) },
    { label: "COD FD", value: pct(kpi.codFd), level: targetLevel(kpi.codFd, targets?.codFd) },
  ];

  return (
    <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
      <div className="px-4 py-2.5 border-b flex items-center justify-between gap-2">
        <div>
          <p className="text-[16px] font-bold text-gray-900 leading-tight">{hub.name}</p>
        </div>
        {loading ? (
          <span className="text-[10px] text-gray-400">memuat…</span>
        ) : error ? (
          <span className="inline-flex items-center gap-1 text-[10px] text-red-600" title={error}>
            <AlertTriangle className="h-3.5 w-3.5" /> tidak tersedia
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] text-green-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> {data?.fetched_at ? `${wibTime(data.fetched_at)} WIB` : "ok"}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2">
        <div className="p-4 border-b md:border-b-0 md:border-r bg-gray-50/60">
          <p className="text-[10px] font-bold text-gray-500 tracking-wide">VOLUME OVERALL</p>
          <p className="text-3xl font-bold text-gray-900 mt-0.5">{int(kpi.volumeOverall)}</p>

          <p className="text-[10px] font-bold text-gray-500 tracking-wide mt-3">VOLUME FRESH</p>
          <p className="text-2xl font-bold text-blue-700 mt-0.5">{int(kpi.volumeFresh)}</p>

          <div className="mt-3 space-y-2">
            <MetricRow
              label="Prod. Dedicated"
              value={int(kpi.prodDedicated)}
              level={targetLevel(kpi.prodDedicated, targets?.prodDedicated)}
            />
            <MetricRow
              label="Prod. Ops"
              value={int(kpi.prodOps)}
              level={targetLevel(kpi.prodOps, targets?.prodOps)}
            />
          </div>
          <Link
            href={`/manager/east-jabo/${hub.slug}`}
            className="inline-block mt-3 text-[11px] font-semibold text-blue-600 hover:underline"
          >
            Open detail →
          </Link>
        </div>

        <div className="p-4">
          <p className="text-[10px] font-bold text-gray-500 tracking-wide mb-2">METRICS KPI</p>
          <div className="space-y-1.5">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="flex items-center justify-between text-[11px]">
                <span className="text-gray-600">{kpi.label}</span>
                <span className={scoreClass(kpi.level)}>{kpi.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricRow({
  label,
  value,
  level = null,
}: {
  label: string;
  value: string;
  level?: TargetLevel | null;
}) {
  return (
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-gray-600">{label}</span>
      <span className={scoreClass(level)}>{value}</span>
    </div>
  );
}


"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Info, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchDashboardJson } from "@/lib/client-fetch";
import { MANAGER_SPVS, getManagerSpv } from "@/lib/manager-spvs";
import { SPV_AFIF_HUBS } from "@/lib/spv-afif-hubs";
import {
  MANAGER_EAST_JABO_HUBS,
  getQueryHubId,
  hubIdentityMatches,
  type ManagerHubConfig,
} from "@/lib/manager-east-jabo-hubs";

/* ---------- Config ---------- */

// 28 hubs per cycle is heavy upstream work, and the Manager view is read less
// often than the SPV one, so it refreshes slower on purpose.
const MANAGER_POLL_INTERVAL_MS = 10 * 60 * 1000;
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

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const int = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? new Intl.NumberFormat("id-ID").format(Math.round(v)) : "-");
const pct = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? `${v.toFixed(2)}%` : "-");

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
  const visibleHubs = activeSpv ? activeSpv.hubs : MANAGER_EAST_JABO_HUBS;

  const loadAll = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setRefreshing(true);

    const results: HubState[] = [];
    for (let i = 0; i < visibleHubs.length; i += CONCURRENCY) {
      const batch = visibleHubs.slice(i, i + CONCURRENCY);
      results.push(...(await Promise.all(batch.map(fetchHubSummary))));
      if (requestIdRef.current !== requestId) return;
    }
    setStates(results);
    setRefreshing(false);
  }, [visibleHubs]);

  useEffect(() => {
    setStates(visibleHubs.map((hub) => ({ hub, loading: true, data: null, error: null })));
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

  const totals = useMemo(() => {
    const loaded = states.filter((s) => s.data);
    const sum = (pick: (d: SummaryPayload) => number) => loaded.reduce((acc, s) => acc + num(pick(s.data!)), 0);
    const freshC1 = sum((d) => d.fresh_c1 ?? 0);
    const deliveredBefore12 = sum((d) => d.delivered_before_12 ?? 0);
    return {
      loaded: loaded.length,
      failed: states.filter((s) => s.error).length,
      volume: sum((d) => d.today_volume ?? 0),
      delivered: sum((d) => d.delivered ?? 0),
      ftd: sum((d) => d.ftd ?? 0),
      sdBefore12: freshC1 > 0 ? (deliveredBefore12 / freshC1) * 100 : Number.NaN,
      fetchedAt: loaded.map((s) => s.data?.fetched_at).filter(Boolean).sort().pop() ?? null,
    };
  }, [states]);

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

        <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          <SummaryCard label="HUB TERBACA" value={`${totals.loaded}/${visibleHubs.length}`} tone="blue" />
          <SummaryCard label="VOLUME" value={int(totals.volume)} tone="green" />
          <SummaryCard label="DELIVERED" value={int(totals.delivered)} tone="green" />
          <SummaryCard label="SD < 12 PM" value={pct(totals.sdBefore12)} tone="teal" />
          <SummaryCard label="HUB GAGAL" value={String(totals.failed)} tone={totals.failed ? "red" : "blue"} />
        </section>

        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">
            Hourly coverage — {activeSpv ? activeSpv.name : "East Jabodetabek"}
          </h2>
          <span className="text-[11px] text-gray-500">
            {totals.fetchedAt ? `Data terakhir ${wibTime(totals.fetchedAt)} WIB` : "Menunggu data"}
          </span>
        </div>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {states.map(({ hub, data, error, loading }) => (
            <HubCard key={hub.slug} hub={hub} data={data} error={error} loading={loading} />
          ))}
        </section>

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
  const afifHub = SPV_AFIF_HUBS.find((item) => item.hmsHubId === hub.hmsHubId);

  const freshSd = (() => {
    const c1 = num(data?.fresh_c1);
    if (!data || data.delivered_just_arrived == null || c1 <= 0) return "-";
    return `${((num(data.delivered_just_arrived) / c1) * 100).toFixed(2)}%`;
  })();

  // Productivity = delivered per assigned dedicated driver; falls back to the
  // average delivered value the SPV page already shows when the pair is missing.
  const prodDedicated = (() => {
    if (!data) return "-";
    const actual = num(data.dedicated_actual);
    const totalDelivered = num(data.dedicated_total_delivered);
    if (actual > 0 && data.dedicated_total_delivered != null) return int(totalDelivered / actual);
    return int(data.dedicated_avg_delivered);
  })();

  const kpis: { label: string; value: string }[] = [
    { label: "Clean Floor", value: pct(data?.clean_floor_c1?.value ?? data?.clean_floor?.value) },
    { label: "SD 12", value: pct(data?.sd_before_12) },
    { label: "Fresh SD", value: freshSd },
    { label: "SD Overall", value: pct(data?.delivered_percentage) },
    { label: "SD Urgent", value: pct(data?.urgent_pct) },
    { label: "Pending 48 Hour", value: pct(data?.pending_48h_pct) },
    { label: "COD FD", value: int(data?.cod_fd) },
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
          <p className="text-3xl font-bold text-gray-900 mt-0.5">{data ? int(data.today_volume) : "-"}</p>

          <p className="text-[10px] font-bold text-gray-500 tracking-wide mt-3">VOLUME FRESH</p>
          <p className="text-2xl font-bold text-blue-700 mt-0.5">{data ? int(num(data.fresh_c1) + num(data.fresh_c2)) : "-"}</p>

          <div className="mt-3 space-y-2">
            <MetricRow label="Prod. Dedicated" value={prodDedicated} />
            <MetricRow label="Prod. Ops" value={data ? int(data.ops_productivity) : "-"} />
          </div>
          {afifHub ? (
            <Link
              href={`/hourly/spv-afif/${afifHub.slug}`}
              className="inline-block mt-3 text-[11px] font-semibold text-blue-600 hover:underline"
            >
              Open detail →
            </Link>
          ) : (
            <p className="mt-3 text-[10px] text-gray-400">Detail hub menyusul setelah hub id terverifikasi</p>
          )}
        </div>

        <div className="p-4">
          <p className="text-[10px] font-bold text-gray-500 tracking-wide mb-2">METRICS KPI</p>
          <div className="space-y-1.5">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="flex items-center justify-between text-[11px]">
                <span className="text-gray-600">{kpi.label}</span>
                <span className="font-semibold text-gray-900">{data ? kpi.value : "-"}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-gray-600">{label}</span>
      <span className="font-semibold text-gray-900">{value}</span>
    </div>
  );
}

function SummaryCard({ label, value, tone }: { label: string; value: string; tone: "blue" | "green" | "red" | "teal" }) {
  const accents = {
    blue: "border-l-blue-500",
    green: "border-l-green-500",
    red: "border-l-red-500",
    teal: "border-l-teal-500",
  } as const;
  const colors = { blue: "text-blue-600", green: "text-green-600", red: "text-red-600", teal: "text-teal-600" } as const;
  return (
    <div className={`bg-white rounded shadow-sm border-l-4 ${accents[tone]} px-3 py-2.5`}>
      <p className="text-[10px] font-bold text-gray-500 tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${colors[tone]}`}>{value}</p>
    </div>
  );
}

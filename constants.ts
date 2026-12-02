export const SUMMARY_POLL_INTERVAL_MS = 180000;
export const SUMMARY_STALE_THRESHOLD_MS = 300000;
export const SUMMARY_TICK_MS = 15000;
// Shared per-hub cache window for /api/hms/summary. One fetch now serves every
// viewer of that hub, so the window sets how stale a card can be, not how much
// load one user generates. 3 minutes matches the hub detail poll interval.
export const SUMMARY_CACHE_TTL_MS = 180000;
export const SUBDISTRICT_POLL_INTERVAL_MS = 300000;

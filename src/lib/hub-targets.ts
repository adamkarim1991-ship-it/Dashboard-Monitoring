// Per-hub scorecard targets from Target.xlsx (period 2026-12-01 .. 2026-12-30).
//
// Each metric has three thresholds: Low is the weakest accepted value, High is
// the full score. That yields four bands -> below Low = no achieve, Low..Medium
// = low, Medium..High = medium, and above High = achieve. For metrics where a
// lower number is better (Pending >48H, COD FD) High is the smallest value, so
// the comparison direction is derived from the thresholds themselves.
//
// Percent metrics are stored as percentages (80.0) so they compare directly with
// the numbers the dashboard prints. Targets only colour the existing KPI values;
// no metric formula, cutoff or history is touched.

export type TargetBand = [low: number, medium: number, high: number];

export type HubTargets = {
  sd12?: TargetBand;
  freshSd?: TargetBand;
  cleanFloor?: TargetBand;
  prodDedicated?: TargetBand;
  prodOps?: TargetBand;
  pending48?: TargetBand;
  codFd?: TargetBand;
};

export const HUB_TARGETS: Record<string, HubTargets> = {
  "GTL Bekasi Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [92.0, 94.0, 96.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.8, 1.7, 1.5], codFd: [4.0, 3.8, 3.6] },
  "GTL Cawang Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [93.0, 95.0, 97.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.5, 1.3, 1.2], codFd: [3.2, 3.0, 2.8] },
  "GTL Duren Sawit Hub": { sd12: [75.0, 80.0, 85.0], freshSd: [92.0, 94.0, 96.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.7, 1.6, 1.5], codFd: [3.8, 3.6, 3.4] },
  "GTL Jati Asih Hub": { sd12: [75.0, 80.0, 85.0], freshSd: [92.0, 93.0, 95.0], cleanFloor: [88.0, 90.0, 92.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.5, 1.4, 1.2], codFd: [3.2, 3.0, 2.8] },
  "GTL Kemayoran 2 Hub": { sd12: [75.0, 80.0, 85.0], freshSd: [91.0, 93.0, 95.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [850.0, 950.0, 1000.0], pending48: [2.2, 2.1, 1.9], codFd: [4.8, 4.6, 4.4] },
  "GTL Pondok Melati Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [93.0, 95.0, 97.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [600.0, 750.0, 900.0], pending48: [1.5, 1.4, 1.2], codFd: [3.3, 3.1, 2.9] },
  "GTL Pulogadung Hub": { sd12: [75.0, 80.0, 85.0], freshSd: [92.0, 94.0, 96.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.9, 1.7, 1.6], codFd: [4.2, 4.0, 3.8] },
  "GTL Cakung Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [89.0, 91.0, 93.0], cleanFloor: [91.0, 93.0, 95.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [850.0, 950.0, 1000.0], pending48: [1.9, 1.8, 1.6], codFd: [4.9, 4.7, 4.5] },
  "GTL Kemayoran Hub": { sd12: [75.0, 80.0, 85.0], freshSd: [91.0, 93.0, 95.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [850.0, 950.0, 1000.0], pending48: [1.8, 1.7, 1.6], codFd: [4.0, 3.8, 3.6] },
  "GTL Cakung 2 Hub": { sd12: [60.0, 65.0, 70.0], freshSd: [88.0, 90.0, 92.0], cleanFloor: [85.0, 87.0, 89.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [2.0, 1.8, 1.7], codFd: [4.0, 3.8, 3.6] },
  "GTL Rawalumbu Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [92.0, 94.0, 96.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.7, 1.6, 1.4], codFd: [3.6, 3.4, 3.2] },
  "GTL Koja Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [91.0, 93.0, 95.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [2.4, 2.3, 2.1], codFd: [4.8, 4.6, 4.4] },
  "GTL Tanahabang Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [84.0, 86.0, 88.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [250.0, 500.0, 750.0], pending48: [2.8, 2.6, 2.5], codFd: [6.3, 6.1, 5.9] },
  "GTL Bekasi Barat Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [92.0, 94.0, 96.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.6, 1.5, 1.3], codFd: [3.4, 3.2, 3.0] },
  "GTL Ciracas Hub": { sd12: [75.0, 80.0, 85.0], freshSd: [92.0, 93.0, 95.0], cleanFloor: [91.0, 93.0, 95.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.9, 1.8, 1.6], codFd: [4.0, 3.8, 3.6] },
  "GTL Bekasi Utara Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [91.0, 93.0, 95.0], cleanFloor: [91.0, 93.0, 95.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.6, 1.5, 1.3], codFd: [3.4, 3.2, 3.0] },
  "GTL Gambir Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [90.0, 92.0, 94.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [600.0, 750.0, 900.0], pending48: [2.6, 2.4, 2.2], codFd: [6.0, 5.8, 5.5] },
  "GTL Kramatjati Hub": { sd12: [65.0, 70.0, 75.0], freshSd: [91.0, 93.0, 95.0], cleanFloor: [93.0, 95.0, 97.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [2.0, 1.9, 1.7], codFd: [4.2, 4.0, 3.8] },
  "GTL Bekasi Timur Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [93.0, 95.0, 97.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [850.0, 950.0, 1000.0], pending48: [1.4, 1.3, 1.1], codFd: [2.9, 2.7, 2.5] },
  "GTL Jatinegara Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [91.0, 93.0, 95.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [2.2, 2.1, 1.9], codFd: [4.7, 4.5, 4.3] },
  "GTL Pasar Rebo Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [92.0, 94.0, 96.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [2.0, 1.9, 1.8], codFd: [4.4, 4.2, 4.0] },
  "GTL Tambun Selatan Hub": { sd12: [80.0, 85.0, 90.0], freshSd: [92.0, 94.0, 96.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [1.6, 1.4, 1.3], codFd: [3.2, 3.0, 2.8] },
  "GTL Cengkareng Hub": { sd12: [55.0, 60.0, 65.0], freshSd: [83.0, 85.0, 87.0], cleanFloor: [75.0, 80.0, 85.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [600.0, 750.0, 900.0], pending48: [1.9, 1.8, 1.6], codFd: [4.6, 4.4, 4.2] },
  "GTL Matraman Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [88.0, 90.0, 92.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [600.0, 750.0, 900.0], pending48: [2.1, 2.0, 1.8], codFd: [5.0, 4.8, 4.6] },
  "GTL Tanjung Priok Hub": { sd12: [60.0, 65.0, 70.0], freshSd: [84.0, 86.0, 88.0], cleanFloor: [75.0, 80.0, 85.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [250.0, 500.0, 750.0], pending48: [2.4, 2.3, 2.2], codFd: [5.6, 5.4, 5.2] },
  "GTL Cilincing Hub": { sd12: [70.0, 75.0, 80.0], freshSd: [91.0, 93.0, 95.0], cleanFloor: [95.0, 97.0, 99.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [900.0, 1000.0, 1100.0], pending48: [2.2, 2.1, 1.9], codFd: [4.2, 4.0, 3.8] },
  "GTL Senen Hub": { sd12: [65.0, 70.0, 75.0], freshSd: [82.0, 84.0, 86.0], cleanFloor: [91.0, 93.0, 95.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [600.0, 750.0, 900.0], pending48: [2.8, 2.7, 2.5], codFd: [5.8, 5.6, 5.4] },
  "GTL Taman Sari Hub": { sd12: [55.0, 60.0, 65.0], freshSd: [81.0, 83.0, 85.0], cleanFloor: [89.0, 91.0, 93.0], prodDedicated: [110.0, 120.0, 135.0], prodOps: [250.0, 500.0, 750.0], pending48: [2.6, 2.5, 2.3], codFd: [5.6, 5.4, 5.2] },
};

export type TargetLevel = "achieve" | "medium" | "low" | "none";

/** Which band a value falls in. null when the hub or metric has no target. */
export function targetLevel(
  value: number | null | undefined,
  band: TargetBand | undefined
): TargetLevel | null {
  if (value == null || !Number.isFinite(value) || !band) return null;
  const [low, medium, high] = band;
  if (high >= low) {
    if (value >= high) return "achieve";
    if (value >= medium) return "medium";
    if (value >= low) return "low";
    return "none";
  }
  if (value <= high) return "achieve";
  if (value <= medium) return "medium";
  if (value <= low) return "low";
  return "none";
}

/** Target bands for a hub, matched on its display name. */
export function hubTargetsFor(name: string): HubTargets | undefined {
  return HUB_TARGETS[name.trim()];
}

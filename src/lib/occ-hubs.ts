export type OccHubConfig = {
  slug: string;
  hmsHubId: string;
  name: string;
  shortName: string;
  /** Hidden hubs keep their config for legacy routes but never show up in OCC navigation. */
  hidden?: boolean;
  fmDistrict?: {
    key: string;
    label: string;
    districtIds: string;
  };
};

export const OCC_HUBS: Record<string, OccHubConfig> = {
  jatinegara: {
    slug: "jatinegara",
    hmsHubId: "460450593288",
    name: "GTL Jatinegara Hub",
    shortName: "JATINEGARA",
    fmDistrict: { key: "jatinegara", label: "Jatinegara", districtIds: "2293" },
  },
  "duren-sawit": {
    slug: "duren-sawit",
    hmsHubId: "272",
    name: "GTL Duren Sawit Hub",
    shortName: "DUREN SAWIT",
    // OCC is Jatinegara-only. Duren Sawit stays configured for legacy
    // /hourly/duren-sawit and /manager/duren-sawit routes, but it is not
    // offered in the OCC dashboard and /occ/duren-sawit returns 404.
    hidden: true,
  },
};

export const DEFAULT_OCC_SLUG = "jatinegara";

/** Hubs that the OCC dashboard exposes in navigation. */
export const OCC_VISIBLE_HUBS = Object.values(OCC_HUBS).filter((hub) => !hub.hidden);

export function getOccHub(slug?: string | null): OccHubConfig | null {
  if (!slug) return OCC_HUBS[DEFAULT_OCC_SLUG];
  const hub = OCC_HUBS[slug as keyof typeof OCC_HUBS] ?? null;
  if (!hub || hub.hidden) return null;
  return hub;
}

export function getOccHubByHmsId(hmsHubId: string): OccHubConfig | null {
  return Object.values(OCC_HUBS).find((hub) => hub.hmsHubId === hmsHubId && !hub.hidden) ?? null;
}

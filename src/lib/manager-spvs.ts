// Manager East Jabodetabek -> SPV -> hub hierarchy.
//
// Split confirmed from the coordinator's coverage table:
//   Sedos Renaldi : Cakung, Cengkareng, Cilincing, Gambir, Kemayoran, Kemayoran 2,
//                   Koja, Taman Sari, Tanjung Priok
//   Isnandar      : Bekasi, Bekasi Barat, Bekasi Timur, Bekasi Utara, Cakung 2,
//                   Cawang, Jati Asih, Pondok Melati, Rawalumbu, Tambun Selatan
//   Afif Effendi  : the 9 hubs already served by the existing SPV Afif dashboard
//                   (Ciracas, Duren Sawit, Jatinegara, Kramatjati, Matraman,
//                    Pasar Rebo, Pulogadung, Senen, Tanahabang)
//
// Only the Afif hubs have verified HMS ids today; the others are listed so the
// coverage is complete and visible, and they render as "mapping pending" rather
// than showing invented numbers.

import { SPV_AFIF_HUBS } from "@/lib/spv-afif-hubs";
import { MANAGER_EAST_JABO_HUBS, type ManagerHubConfig } from "@/lib/manager-east-jabo-hubs";

export type ManagerSpvConfig = {
  slug: string;
  name: string;
  hubs: ManagerHubConfig[];
  detailAvailable: boolean;
  note?: string;
};

function hubsBySlug(slugs: string[]): ManagerHubConfig[] {
  return slugs.map((slug) => {
    const hub = MANAGER_EAST_JABO_HUBS.find((item) => item.slug === slug);
    if (!hub) throw new Error(`manager-spvs: unknown hub slug ${slug}`);
    return hub;
  });
}

function afifCoverage(): ManagerHubConfig[] {
  return SPV_AFIF_HUBS.map((hub) => {
    const matching = MANAGER_EAST_JABO_HUBS.find((item) => item.hmsHubId === hub.hmsHubId);
    if (!matching) throw new Error(`manager-spvs: SPV Afif hub not present in Manager coverage: ${hub.slug}`);
    return matching;
  });
}

export const MANAGER_SPVS: ManagerSpvConfig[] = [
  {
    slug: "afif-effendi",
    name: "Afif Effendi",
    hubs: afifCoverage(),
    detailAvailable: true,
    note: "9 hub, coverage dan detail sudah tersedia",
  },
  {
    slug: "sedos-renaldi",
    name: "Sedos Renaldi",
    hubs: hubsBySlug([
      "cakung",
      "cengkareng",
      "cilincing",
      "gambir",
      "kemayoran",
      "kemayoran-2",
      "koja",
      "taman-sari",
      "tanjung-priok",
    ]),
    detailAvailable: false,
    note: "9 hub, facility id HMS belum terpetakan",
  },
  {
    slug: "isnandar",
    name: "Isnandar",
    hubs: hubsBySlug([
      "bekasi",
      "bekasi-barat",
      "bekasi-timur",
      "bekasi-utara",
      "cakung-2",
      "cawang",
      "jati-asih",
      "pondok-melati",
      "rawalumbu",
      "tambun-selatan",
    ]),
    detailAvailable: false,
    note: "10 hub, facility id HMS belum terpetakan",
  },
];

export function getManagerSpv(slug?: string | null): ManagerSpvConfig | null {
  if (!slug) return null;
  return MANAGER_SPVS.find((spv) => spv.slug === slug) ?? null;
}

export function getAssignedHubCount(): number {
  const seen = new Set<string>();
  for (const spv of MANAGER_SPVS) {
    for (const hub of spv.hubs) seen.add(hub.hmsHubId ?? hub.slug);
  }
  return seen.size;
}

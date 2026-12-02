// Manager East Jabodetabek coverage.
//
// 28 hubs live in the "Jabodetabek - East" cluster (verified from the WFM facility
// list). "GTL Ciracas Hub" appeared twice in the requested list, so it is counted
// once here.
//
// Two identifiers must not be mixed up:
//   facilityId  - WFM facility id, verified for every hub below
//   hmsHubId    - TMS hub id used by the summary API
//
// Every hmsHubId below is verified against the HMS hub catalogue
// (GET /tms/api/lms/v1/hubs -> id + facility_code) on 2026-12-02, then
// confirmed against OPC /dc/v1/oneservice api_id 7564027893345453074: all 28
// hub ids returned a row whose hub_name matches the hub. Never fall back to
// facilityId: the two namespaces overlap (WFM 67 is "GTL Cakung Hub" but TMS 67
// is "Hub Sambikerep"), so a fallback silently shows another hub's numbers.

export type ManagerHubConfig = {
  slug: string;
  name: string;
  shortName: string;
  facilityCode: string;
  facilityId: string;
  hmsHubId: string;
};

export const MANAGER_EAST_JABO_HUBS: ManagerHubConfig[] = [
  { slug: "ciracas", name: "GTL Ciracas Hub", shortName: "CIRACAS", facilityCode: "GTLCRC", facilityId: "250587130116", hmsHubId: "294" },
  { slug: "cawang", name: "GTL Cawang Hub", shortName: "CAWANG", facilityCode: "GTLCWG", facilityId: "71", hmsHubId: "40" },
  { slug: "duren-sawit", name: "GTL Duren Sawit Hub", shortName: "DUREN SAWIT", facilityCode: "GTLDSW", facilityId: "207", hmsHubId: "272" },
  { slug: "jati-asih", name: "GTL Jati Asih Hub", shortName: "JATI ASIH", facilityCode: "GTLJTH", facilityId: "204", hmsHubId: "270" },
  { slug: "kemayoran-2", name: "GTL Kemayoran 2 Hub", shortName: "KEMAYORAN 2", facilityCode: "GTLKMN", facilityId: "205", hmsHubId: "271" },
  { slug: "pondok-melati", name: "GTL Pondok Melati Hub", shortName: "PONDOK MELATI", facilityCode: "GTLPMI", facilityId: "211", hmsHubId: "276" },
  { slug: "pulogadung", name: "GTL Pulogadung Hub", shortName: "PULOGADUNG", facilityCode: "GTLPGN", facilityId: "210", hmsHubId: "275" },
  { slug: "cakung", name: "GTL Cakung Hub", shortName: "CAKUNG", facilityCode: "GTLCKU", facilityId: "67", hmsHubId: "38" },
  { slug: "kemayoran", name: "GTL Kemayoran Hub", shortName: "KEMAYORAN", facilityCode: "GTLKMY", facilityId: "75", hmsHubId: "57" },
  { slug: "cakung-2", name: "GTL Cakung 2 Hub", shortName: "CAKUNG 2", facilityCode: "GTLCKN", facilityId: "250949339396", hmsHubId: "304" },
  { slug: "rawalumbu", name: "GTL Rawalumbu Hub", shortName: "RAWALUMBU", facilityCode: "GTLRWL", facilityId: "250949337604", hmsHubId: "290" },
  { slug: "koja", name: "GTL Koja Hub", shortName: "KOJA", facilityCode: "GTLKOJ", facilityId: "250587130884", hmsHubId: "295" },
  { slug: "tanahabang", name: "GTL Tanahabang Hub", shortName: "TANAHABANG", facilityCode: "GTLTNA", facilityId: "250023243524", hmsHubId: "302" },
  { slug: "bekasi-barat", name: "GTL Bekasi Barat Hub", shortName: "BEKASI BARAT", facilityCode: "GTLBKB", facilityId: "250752973316", hmsHubId: "293" },
  { slug: "bekasi", name: "GTL Bekasi Hub", shortName: "BEKASI", facilityCode: "GTLBKS", facilityId: "61", hmsHubId: "34" },
  { slug: "bekasi-utara", name: "GTL Bekasi Utara Hub", shortName: "BEKASI UTARA", facilityCode: "GTLBKU", facilityId: "250752974340", hmsHubId: "298" },
  { slug: "gambir", name: "GTL Gambir Hub", shortName: "GAMBIR", facilityCode: "GTLGBR", facilityId: "250587129092", hmsHubId: "289" },
  { slug: "kramatjati", name: "GTL Kramatjati Hub", shortName: "KRAMATJATI", facilityCode: "GTLKJT", facilityId: "250940978948", hmsHubId: "303" },
  { slug: "bekasi-timur", name: "GTL Bekasi Timur Hub", shortName: "BEKASI TIMUR", facilityCode: "GTLBKT", facilityId: "250940977924", hmsHubId: "299" },
  { slug: "jatinegara", name: "GTL Jatinegara Hub", shortName: "JATINEGARA", facilityCode: "GTLJTN", facilityId: "250625739524", hmsHubId: "460450593288" },
  { slug: "pasar-rebo", name: "GTL Pasar Rebo Hub", shortName: "PASAR REBO", facilityCode: "GTLPSB", facilityId: "252806427652", hmsHubId: "460450593295" },
  { slug: "tambun-selatan", name: "GTL Tambun Selatan Hub", shortName: "TAMBUN SELATAN", facilityCode: "GTLTMS", facilityId: "250993963780", hmsHubId: "460450593286" },
  { slug: "cengkareng", name: "GTL Cengkareng Hub", shortName: "CENGKARENG", facilityCode: "GTLCGK", facilityId: "66", hmsHubId: "37" },
  { slug: "matraman", name: "GTL Matraman Hub", shortName: "MATRAMAN", facilityCode: "GTLMTR", facilityId: "253287110660", hmsHubId: "460450593308" },
  { slug: "tanjung-priok", name: "GTL Tanjung Priok Hub", shortName: "TANJUNG PRIOK", facilityCode: "GTLTJP", facilityId: "253479098884", hmsHubId: "460450593311" },
  { slug: "cilincing", name: "GTL Cilincing Hub", shortName: "CILINCING", facilityCode: "GTLCLC", facilityId: "257007240964", hmsHubId: "6394101723921" },
  { slug: "senen", name: "GTL Senen Hub", shortName: "SENEN", facilityCode: "GTLSEN", facilityId: "253287112452", hmsHubId: "460450593312" },
  { slug: "taman-sari", name: "GTL Taman Sari Hub", shortName: "TAMAN SARI", facilityCode: "GTLTAM", facilityId: "255151832324", hmsHubId: "6394101723909" },
];

export function getMappedManagerHubs(): ManagerHubConfig[] {
  return MANAGER_EAST_JABO_HUBS;
}

export function getQueryHubId(hub: ManagerHubConfig): string {
  return hub.hmsHubId;
}

function normalizeHubName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\bgtl\b/g, "")
    .replace(/\bhub\b/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

/**
 * Guards against showing metrics that belong to a different hub.
 *
 * Strict equality only: substring matching confused Cakung with Cakung 2 and
 * Kemayoran with Kemayoran 2. Every hub above matches exactly once GTL/Hub and
 * punctuation are normalised ("GTL Hub Matraman" -> "matraman",
 * "GTL Tamansari Hub" -> "tamansari" vs "GTL Taman Sari Hub" -> "tamansari").
 */
export function hubIdentityMatches(expected: ManagerHubConfig, actualName?: string | null): boolean {
  if (!actualName) return false;
  const a = normalizeHubName(actualName);
  const b = normalizeHubName(expected.name);
  if (!a || !b) return false;
  return a === b;
}

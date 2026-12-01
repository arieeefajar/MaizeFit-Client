/**
 * Helper format tampilan data dari backend.
 * Backend mengirim kolom DECIMAL sebagai string (mis. "-8.1130000", "3.00")
 * dan waktu dalam UTC (ISO), jadi semuanya dinormalisasi di sini.
 */

/** Ubah string/angka ke number; null jika kosong atau bukan angka. */
export function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Format angka gaya Indonesia, mis. 1.75 → "1,75".
 * minFractionDigits memaksa jumlah desimal, mis. (5.7, 2, 2) → "5,70".
 */
export function formatNumber(value, maxFractionDigits = 2, minFractionDigits = 0) {
  const n = toNumber(value);
  if (n === null) return "-";
  return n.toLocaleString("id-ID", {
    minimumFractionDigits: Math.min(minFractionDigits, maxFractionDigits),
    maximumFractionDigits: maxFractionDigits,
  });
}

/**
 * Format koordinat GPS dengan titik desimal (standar GPS), mis.
 * "-8.113000, 113.834000". Koma desimal Indonesia tidak dipakai di sini
 * karena akan tertukar dengan koma pemisah latitude dan longitude.
 */
export function formatCoordinates(coordinates) {
  const lat = toNumber(coordinates?.latitude);
  const lng = toNumber(coordinates?.longitude);
  if (lat === null || lng === null) return "-";
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

/** Format tanggal ke zona WIB, mis. "24 Nov 2026". */
export function formatDate(value, withTime = false) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
  });
}

/**
 * Kelas kesesuaian lahan hasil model ML (klasifikasi FAO).
 * N = tidak sesuai; tidak dihasilkan model, tapi disiapkan agar tampilan aman.
 */
export const SUITABILITY = {
  S1: {
    label: "Sangat Sesuai",
    badge: "badge badge-green",
    description: "Sangat sesuai untuk budidaya jagung tanpa perbaikan berarti.",
  },
  S2: {
    label: "Cukup Sesuai",
    badge: "badge badge-yellow",
    description:
      "Cukup sesuai; faktor pembatas perlu diperbaiki ringan (mis. pemupukan atau bahan organik).",
  },
  S3: {
    label: "Sesuai Marginal",
    badge: "badge badge-red",
    description:
      "Sesuai marginal; faktor pembatas cukup berat dan perlu perbaikan intensif sebelum ditanami jagung.",
  },
  N: {
    label: "Tidak Sesuai",
    badge: "badge badge-red",
    description: "Tidak sesuai untuk budidaya jagung.",
  },
};

export const SUITABILITY_CLASSES = ["S1", "S2", "S3"];

/** Label lengkap kelas, mis. "S1 · Sangat Sesuai"; "Belum dievaluasi" jika kosong. */
export function suitabilityLabel(cls) {
  if (!cls) return "Belum dievaluasi";
  const info = SUITABILITY[cls];
  return info ? `${cls} · ${info.label}` : cls;
}

/** Class CSS badge untuk kelas kesesuaian. */
export function suitabilityBadge(cls) {
  return SUITABILITY[cls]?.badge || "badge";
}

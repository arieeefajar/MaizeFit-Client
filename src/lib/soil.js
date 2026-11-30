/**
 * Klasifikasi tekstur tanah USDA dari persentase pasir, debu, dan liat.
 * Port 1:1 dari fungsi klasifikasi_tekstur_usda() di backend
 * (MaizeFit-Server: python/predict.py) supaya tekstur yang ditampilkan
 * sama dengan yang dipakai model saat menentukan faktor pembatas.
 *
 * @returns {string|null} nama tekstur, atau null jika data tidak lengkap
 */
export function soilTexture(sandValue, siltValue, clayValue) {
  const sandRaw = Number(sandValue);
  const siltRaw = Number(siltValue);
  const clayRaw = Number(clayValue);
  if (![sandRaw, siltRaw, clayRaw].every(Number.isFinite)) return null;

  const total = sandRaw + siltRaw + clayRaw;
  if (total <= 0) return null;
  const sand = (sandRaw / total) * 100;
  const silt = (siltRaw / total) * 100;
  const clay = (clayRaw / total) * 100;

  if (silt + 1.5 * clay < 15) return "Sand";
  if (silt + 1.5 * clay >= 15 && silt + 2 * clay < 30) return "Loamy Sand";
  if (
    (clay >= 7 && clay < 20 && sand > 52 && silt + 2 * clay >= 30) ||
    (clay < 7 && silt < 50 && silt + 2 * clay >= 30)
  )
    return "Sandy Loam";
  if (clay >= 7 && clay < 27 && silt >= 28 && silt < 50 && sand <= 52) return "Loam";
  if ((silt >= 50 && clay >= 12 && clay < 27) || (silt >= 50 && silt < 80 && clay < 12))
    return "Silt Loam";
  if (silt >= 80 && clay < 12) return "Silt";
  if (clay >= 20 && clay < 35 && silt < 28 && sand > 45) return "Sandy Clay Loam";
  if (clay >= 27 && clay < 40 && sand > 20 && sand <= 45) return "Clay Loam";
  if (clay >= 27 && clay < 40 && sand <= 20) return "Silty Clay Loam";
  if (clay >= 35 && sand > 45) return "Sandy Clay";
  if (clay >= 40 && silt >= 40) return "Silty Clay";
  return "Clay";
}

// ============================================================
// Evaluasi kelas per parameter tanah untuk jagung
// Ambang batas: Juknis Evaluasi Lahan BBSDLP (2011) — sama dengan
// identifikasi_faktor_pembatas() di python/predict.py backend dan
// evaluateSoilParameters() di aplikasi mobile (src/utils/landHelpers.ts).
// Satuan dari backend: pH, SOC g/kg, KTK cmol/kg, pasir/debu/liat %.
// ============================================================

// Nama tekstur USDA dalam bahasa Indonesia
const TEXTURE_NAMES_ID = {
  Sand: "Pasir",
  "Loamy Sand": "Pasir Berlempung",
  "Sandy Loam": "Lempung Berpasir",
  Loam: "Lempung",
  "Silt Loam": "Lempung Berdebu",
  Silt: "Debu",
  "Sandy Clay Loam": "Lempung Liat Berpasir",
  "Clay Loam": "Lempung Berliat",
  "Silty Clay Loam": "Lempung Liat Berdebu",
  "Sandy Clay": "Liat Berpasir",
  "Silty Clay": "Liat Berdebu",
  Clay: "Liat",
};

// Kelompok tekstur menurut Juknis BBSDLP
const TEXTURE_GROUPS = {
  Sand: "kasar",
  "Loamy Sand": "kasar",
  "Sandy Loam": "agak kasar",
  Loam: "sedang",
  "Silt Loam": "sedang",
  Silt: "sedang",
  "Sandy Clay Loam": "agak halus",
  "Clay Loam": "agak halus",
  "Silty Clay Loam": "agak halus",
  "Sandy Clay": "halus",
  "Silty Clay": "halus",
  Clay: "halus",
};

/** Nama tekstur dalam bahasa Indonesia, mis. "Clay Loam" → "Lempung Berliat". */
export function textureNameId(usdaTexture) {
  return TEXTURE_NAMES_ID[usdaTexture] || usdaTexture || "-";
}

function evaluatePh(ph) {
  if (ph >= 5.8 && ph <= 7.8) return { kelas: "S1", status: "Netral (5,8 – 7,8)" };
  if (ph >= 5.5 && ph < 5.8) return { kelas: "S2", status: "Agak Masam (5,5 – 5,8)" };
  if (ph > 7.8 && ph <= 8.2) return { kelas: "S2", status: "Agak Basa (7,8 – 8,2)" };
  if (ph < 5.5) return { kelas: "S3", status: "Masam (< 5,5)" };
  return { kelas: "S3", status: "Basa (> 8,2)" };
}

// socGKg dalam g/kg; ambang 12 dan 8 g/kg = 1,2 % dan 0,8 %
function evaluateSoc(socGKg) {
  if (socGKg > 12) return { kelas: "S1", status: "Tinggi (> 1,2%)" };
  if (socGKg >= 8) return { kelas: "S2", status: "Sedang (0,8 – 1,2%)" };
  return { kelas: "S3", status: "Rendah (< 0,8%)" };
}

function evaluateCec(cec) {
  if (cec > 16) return { kelas: "S1", status: "Tinggi (> 16 cmol/kg)" };
  if (cec >= 5) return { kelas: "S2", status: "Sedang (5 – 16 cmol/kg)" };
  return { kelas: "S3", status: "Rendah (< 5 cmol/kg)" };
}

function evaluateTexture(usdaTexture) {
  const group = TEXTURE_GROUPS[usdaTexture];
  if (group === "kasar") return { kelas: "N", status: "Tidak Sesuai (Kasar)" };
  if (group === "agak kasar") return { kelas: "S3", status: "Sesuai Marginal (Agak Kasar)" };
  return { kelas: "S1", status: "Sesuai (Halus / Agak Halus / Sedang)" };
}

/**
 * Evaluasi parameter tanah satu lahan.
 *
 * Faktor pembatas ditandai dengan aturan yang sama seperti backend: parameter
 * yang kelasnya sama dengan kelas akhir lahan; jika tidak ada, parameter
 * dengan kelas terburuk. Lahan S1 tidak punya faktor pembatas.
 *
 * @param {object} evaluation objek `evaluation` dari GET /lands
 * @returns {{ texture: string|null, params: Array<{ key, label, value, unit,
 *   extra, kelas, status, isLimiting }> } | null}
 */
export function evaluateSoilParameters(evaluation) {
  if (!evaluation) return null;
  const num = (v) => (v === null || v === undefined || v === "" ? NaN : Number(v));
  const ph = num(evaluation.ph);
  const soc = num(evaluation.soc);
  const cec = num(evaluation.cec);
  if (![ph, soc, cec].every(Number.isFinite)) return null;

  const texture = soilTexture(evaluation.sand, evaluation.silt, evaluation.clay);

  const params = [
    { key: "ph", label: "pH Tanah (H₂O)", value: ph, unit: "", ...evaluatePh(ph) },
    {
      key: "soc",
      label: "C-Organik (SOC)",
      // Backend menyimpan g/kg; 1 % = 10 g/kg
      value: soc / 10,
      unit: "%",
      extra: { value: soc, unit: "g/kg" },
      ...evaluateSoc(soc),
    },
    { key: "cec", label: "KTK / CEC", value: cec, unit: "cmol/kg", ...evaluateCec(cec) },
    {
      key: "texture",
      label: "Kelas Tekstur Tanah",
      value: textureNameId(texture),
      unit: "",
      ...evaluateTexture(texture),
    },
  ];

  const finalClass = evaluation.suitability_class;
  if (finalClass && finalClass !== "S1") {
    const rank = { S1: 0, S2: 1, S3: 2, N: 3 };
    let limiting = params.filter((p) => p.kelas === finalClass);
    if (limiting.length === 0) {
      const worst = Math.max(...params.map((p) => rank[p.kelas] ?? 0));
      limiting = params.filter((p) => (rank[p.kelas] ?? 0) === worst);
    }
    limiting.forEach((p) => {
      p.isLimiting = true;
    });
  }
  params.forEach((p) => {
    p.isLimiting = Boolean(p.isLimiting);
  });

  return { texture, params };
}

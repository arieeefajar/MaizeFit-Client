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

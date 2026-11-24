
import { supabase } from "../lib/supabase";

export async function getDashboardStats() {
  const [
    users,
    lahan,
    kecamatan,
    parameter,
    aturan,
    prediksi,
  ] = await Promise.all([
    supabase.from("users").select("*", { count: "exact", head: true }),
    supabase.from("Lahan").select("*", { count: "exact", head: true }),
    supabase.from("Kecamatan").select("*", { count: "exact", head: true }),
    supabase.from("Parameter").select("*", { count: "exact", head: true }),
    supabase.from("Detail_parameter").select("*", { count: "exact", head: true }),
    supabase.from("Prediksi").select("*", { count: "exact", head: true }),
  ]);

  const results = [users, lahan, kecamatan, parameter, aturan, prediksi];
  const failed = results.find((result) => result.error);

  if (failed) throw failed.error;

  return {
    totalPengguna: users.count ?? 0,
    totalLahan: lahan.count ?? 0,
    totalKecamatan: kecamatan.count ?? 0,
    totalParameter: parameter.count ?? 0,
    totalAturan: aturan.count ?? 0,
    totalPenilaian: prediksi.count ?? 0,
  };
}

export async function getPrediksiData() {
  const { data, error } = await supabase
    .from("Prediksi")
    .select("id, tanggal, skor_kelayakan, probabilitas, id_lahan")
    .order("tanggal", { ascending: true });

  if (error) throw error;
  return data ?? [];
}




export async function getLahanMapData() {
  const { data, error } = await supabase
    .from("Lahan")
    .select(`
      id,
      id_kecamatan,
      id_user,
      langtitude,
      longtitude,
      users (
        id,
        fullname,
        username
      ),
      Kecamatan (
        id,
        created_at
      )
    `);

  if (error) throw error;

  return (data ?? []).filter((item) => {
    const lat = Number(item.langtitude);
    const lng = Number(item.longtitude);

    return (
      item.langtitude !== null &&
      item.longtitude !== null &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    );
  });
}

import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { landService } from "../services/api";
import {
  toNumber,
  formatNumber,
  suitabilityLabel,
  suitabilityBadge,
} from "../lib/format";

// Icon marker
const markerIcon = new L.Icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",

  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",

  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",

  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Titik tengah sekitar Kabupaten Jember (dipakai jika belum ada lahan)
const POSISI_AWAL = [-8.165, 113.715];

/**
 * Ambil koordinat dari data lahan backend ({ coordinates: { latitude, longitude } },
 * nilainya string DECIMAL). Lahan dengan koordinat tidak valid dilewati.
 */
function toMarkers(lands) {
  return (lands || [])
    .map((land) => ({
      ...land,
      lat: toNumber(land.coordinates?.latitude),
      lng: toNumber(land.coordinates?.longitude),
    }))
    .filter(
      (m) =>
        m.lat !== null &&
        m.lng !== null &&
        Math.abs(m.lat) <= 90 &&
        Math.abs(m.lng) <= 180,
    );
}

// Atur zoom agar semua marker terlihat setiap kali data berubah
function FitToMarkers({ markers }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], 14);
    } else if (markers.length > 1) {
      map.fitBounds(
        markers.map((m) => [m.lat, m.lng]),
        { padding: [40, 40] },
      );
    }
  }, [map, markers]);
  return null;
}

/**
 * Peta sebaran lahan.
 * @param {Array} [lands] data lahan dari halaman pemanggil. Jika tidak
 *   diberikan, komponen mengambil data sendiri dari /api/lands.
 */
function MapLahan({ lands }) {
  const [fetched, setFetched] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (lands !== undefined) return; // data sudah disediakan pemanggil
    landService
      .getAll()
      .then(setFetched)
      .catch((err) => setError(err.message || "Gagal memuat data lahan."));
  }, [lands]);

  const markers = useMemo(
    () => toMarkers(lands !== undefined ? lands : fetched),
    [lands, fetched],
  );

  return (
    <div style={{ width: "100%", height: "500px", position: "relative" }}>
      <MapContainer
        center={POSISI_AWAL}
        zoom={11}
        style={{ width: "100%", height: "100%" }}
      >
        {/* SATELLITE MAP */}
        <TileLayer
          attribution="Tiles &copy; Esri"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />

        {/* LABEL JALAN & TEMPAT */}
        <TileLayer
          attribution="Esri"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
        />

        <FitToMarkers markers={markers} />

        {markers.map((m) => (
          <Marker key={m.land_id} position={[m.lat, m.lng]} icon={markerIcon}>
            <Popup>
              <div style={{ lineHeight: 1.6 }}>
                <strong>Lahan {m.farmer_name}</strong>
                <br />
                Kecamatan: {m.district || "-"}
                <br />
                Luas: {formatNumber(m.area_size)} ha
                <br />
                Surveyor: {m.surveyor?.fullname || "-"}
                <br />
                Kelas:{" "}
                <span className={suitabilityBadge(m.evaluation?.suitability_class)}>
                  {suitabilityLabel(m.evaluation?.suitability_class)}
                </span>
                <br />
                Koordinat: {m.lat}, {m.lng}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {error && (
        <div
          role="alert"
          style={{
            position: "absolute",
            top: 12,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 1000,
            background: "#fff",
            color: "#b91c1c",
            padding: "8px 14px",
            borderRadius: 8,
            fontSize: 13,
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}

export default MapLahan;

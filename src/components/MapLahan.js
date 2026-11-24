
import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getLahanMapData } from "../services/dashboardService";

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

// Mengatur posisi peta berdasarkan marker
function FitMapToMarkers({ dataLahan }) {
  const map = useMap();

  useEffect(() => {
    if (dataLahan.length > 0) {
      const positions = dataLahan.map((lahan) => [
        Number(lahan.langtitude),
        Number(lahan.longtitude),
      ]);

      if (positions.length === 1) {
        map.setView(positions[0], 15);
      } else {
        map.fitBounds(positions, { padding: [40, 40] });
      }
    }
  }, [dataLahan, map]);

  return null;
}

function MapLahan() {
  const [dataLahan, setDataLahan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMap() {
      try {
        const data = await getLahanMapData();

        if (active) {
          setDataLahan(data);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Gagal mengambil data peta.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMap();

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="map-lahan">
      {loading && (
        <p className="map-message">
          Memuat lokasi lahan...
        </p>
      )}

      {error && (
        <p className="map-message map-error">
          {error}
        </p>
      )}

      <MapContainer
        center={[-8.165, 113.715]}
        zoom={12}
        scrollWheelZoom
        style={{
          width: "100%",
          height: "100%",
          minHeight: "330px",
        }}
      >
        <TileLayer
          attribution="Tiles &copy; Esri"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        />

        <TileLayer
          attribution="Labels &copy; Esri"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
        />

        <FitMapToMarkers dataLahan={dataLahan} />

        {dataLahan.map((lahan) => (
          <Marker
            key={lahan.id}
            position={[
              Number(lahan.langtitude),
              Number(lahan.longtitude),
            ]}
            icon={markerIcon}
          >
            <Popup>
              <strong>Lahan #{lahan.id}</strong>

              <p>
                Nama Pemilik:{" "}
                {lahan.users?.fullname ?? "Belum tersedia"}
              </p>

              <p>
                Username:{" "}
                {lahan.users?.username ?? "Belum tersedia"}
              </p>

              <p>
                ID Kecamatan:{" "}
                {lahan.Kecamatan?.id ??
                  lahan.id_kecamatan ??
                  "Belum tersedia"}
              </p>

              <p>
                Latitude: {lahan.langtitude}
              </p>

              <p>
                Longitude: {lahan.longtitude}
              </p>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {!loading && !error && dataLahan.length === 0 && (
        <p className="map-message">
          Belum ada data lahan dengan koordinat yang valid.
        </p>
      )}
    </div>
  );
}

export default MapLahan;

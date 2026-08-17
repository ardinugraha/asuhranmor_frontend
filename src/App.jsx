import { useEffect, useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

function formatRupiah(value) {
  if (value === null || value === undefined) return "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

const SOURCE_LABELS = {
  carsome: "Carsome",
  moladin: "Moladin",
  olx: "OLX",
  mobil123: "Mobil123",
};

function App() {
  const [vehicles, setVehicles] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [year, setYear] = useState("");
  const [result, setResult] = useState(null);
  const [listings, setListings] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/vehicles`)
      .then((res) => res.json())
      .then(setVehicles)
      .catch(() => setError("Gagal memuat daftar kendaraan dari server."));
  }, []);

  async function handleSearch(e) {
    e.preventDefault();
    setError("");
    setResult(null);
    setListings([]);

    const vehicle = vehicles.find((v) => String(v.id) === selectedId);
    if (!vehicle) {
      setError("Pilih kendaraan dulu.");
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ brand: vehicle.brand, model: vehicle.model });
      if (year) params.set("year", year);

      const [avgRes, listingsRes] = await Promise.all([
        fetch(`${API_BASE}/api/prices/average?${params}`),
        fetch(`${API_BASE}/api/listings?${params}`),
      ]);
      const avgData = await avgRes.json();
      const listingsData = await listingsRes.json();

      if (!avgRes.ok) {
        setError(avgData.error || "Terjadi kesalahan.");
        return;
      }
      setResult(avgData);
      setListings(Array.isArray(listingsData) ? listingsData : []);
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>Asuh Ranmor</h1>
        <p>Cek harga pasaran rata-rata kendaraan bekas di Jawa Barat</p>
      </header>

      <form className="search-form" onSubmit={handleSearch}>
        <label>
          Kendaraan
          <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            <option value="">-- Pilih merek & model --</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand} {v.model}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tahun (opsional)
          <input
            type="number"
            placeholder="mis. 2022"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            min="1980"
            max={new Date().getFullYear()}
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Mencari..." : "Cari Harga"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <section className="result">
          <h2>{result.vehicle}</h2>
          <p className="result-meta">
            Tahun: {result.year} &middot; Wilayah: {result.region} &middot; {result.sampleSize} listing
          </p>

          {result.sampleSize === 0 ? (
            <p>Belum ada data untuk kendaraan/tahun ini.</p>
          ) : (
            <div className="price-grid">
              <div className="price-card highlight">
                <span className="label">Rata-rata</span>
                <span className="value">{formatRupiah(result.avgPrice)}</span>
              </div>
              <div className="price-card">
                <span className="label">Terendah</span>
                <span className="value">{formatRupiah(result.minPrice)}</span>
              </div>
              <div className="price-card">
                <span className="label">Tertinggi</span>
                <span className="value">{formatRupiah(result.maxPrice)}</span>
              </div>
            </div>
          )}
        </section>
      )}

      {listings.length > 0 && (
        <section className="listings">
          <h3>Daftar Listing ({listings.length})</h3>
          <ul className="listing-list">
            {listings.map((l) => (
              <li key={l.id} className="listing-item">
                <div className="listing-main">
                  <span className={`source-badge source-${l.source}`}>
                    {SOURCE_LABELS[l.source] || l.source}
                  </span>
                  <span className="listing-price">{formatRupiah(l.price)}</span>
                </div>
                <div className="listing-meta">
                  {l.year} &middot; {l.city}
                  {l.mileageKm ? ` · ${l.mileageKm.toLocaleString("id-ID")} km` : ""}
                </div>
                <a href={l.sourceUrl} target="_blank" rel="noopener noreferrer" className="listing-link">
                  Lihat listing asli &rarr;
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="page-footer">
        <p>
          Sumber data: Carsome &amp; Moladin (harga dealer/lelang, bukan harga jual-beli organik
          antar individu).
        </p>
      </footer>
    </div>
  );
}

export default App;

import { useState } from "react";

const DEMO_STATIONS = [
  { id: 1, name: "Ramses Square Central", city: "Cairo", routeCount: 3 },
  { id: 2, name: "Tanta Bus Terminal", city: "Tanta", routeCount: 2 },
  { id: 3, name: "Alexandria Misr Station", city: "Alexandria", routeCount: 2 },
  { id: 4, name: "Port Said Station", city: "Port Said", routeCount: 1 },
  { id: 5, name: "Mansoura Gateway", city: "Mansoura", routeCount: 2 },
  { id: 6, name: "Aswan Station", city: "Aswan", routeCount: 1 },
  { id: 7, name: "Luxor Station", city: "Luxor", routeCount: 1 },
  { id: 8, name: "Suez Terminal", city: "Suez", routeCount: 1 },
];

export default function StationsManagement() {
  const [stations] = useState(DEMO_STATIONS);
  const [search, setSearch] = useState("");

  const filtered = stations.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.city.toLowerCase().includes(search.toLowerCase())
  );

  const cities = [...new Set(stations.map(s => s.city))];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Station Management</div>
          <div className="page-subtitle">{stations.length} stations across {cities.length} cities</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12, marginBottom: 24 }}>
        {cities.map(city => {
          const count = stations.filter(s => s.city === city).length;
          return (
            <div key={city} className="stat-card">
              <div className="icon-wrap" style={{ background: "#dbeafe" }}>
                <span className="material-symbols-outlined" style={{ color: "#1d4ed8", fontSize: 20 }}>location_city</span>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{count}</div>
              <div style={{ fontSize: 13, color: "var(--muted-foreground)", fontWeight: 600 }}>{city}</div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="search-bar">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
            <input placeholder="Search stations..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Station Name</th>
              <th>City</th>
              <th>Routes</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(s => (
              <tr key={s.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 32, height: 32, background: "#f1f5f9", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--primary)" }}>location_on</span>
                    </div>
                    <span style={{ fontWeight: 600 }}>{s.name}</span>
                  </div>
                </td>
                <td><span className="badge badge-blue">{s.city}</span></td>
                <td style={{ fontWeight: 600 }}>{s.routeCount} route{s.routeCount !== 1 ? "s" : ""}</td>
                <td><span className="badge badge-success">Active</span></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={4} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 32 }}>No stations found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

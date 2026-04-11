import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Station {
  id: number;
  name: string;
  city: string;
}

export default function StationsManagement() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", city: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    api.getStations().then(setStations).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = stations.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.city.toLowerCase().includes(search.toLowerCase())
  );

  const cities = [...new Set(stations.map(s => s.city))];

  const handleAdd = async () => {
    if (!form.name || !form.city) { setError("Name and city are required"); return; }
    setSaving(true); setError("");
    try {
      await api.createStation(form);
      setShowAdd(false); setForm({ name: "", city: "" }); load();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Error"); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this station?")) return;
    try { await api.deleteStation(id); load(); } catch { alert("Cannot delete station — it may be linked to a route."); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Station Management</div>
          <div className="page-subtitle">{stations.length} stations across {cities.length} cities</div>
        </div>
        <button className="btn-primary" onClick={() => { setShowAdd(true); setError(""); }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
          Add Station
        </button>
      </div>

      {showAdd && (
        <div className="card" style={{ padding: 24, marginBottom: 24, border: "2px solid var(--primary)" }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>New Station</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Station Name</label>
              <input className="form-input" placeholder="e.g. Nakla Terminal" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>City</label>
              <input className="form-input" placeholder="e.g. Nakla" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
            </div>
          </div>
          {error && <div style={{ color: "var(--destructive)", fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary" onClick={handleAdd} disabled={saving}>{saving ? "Saving..." : "Save Station"}</button>
            <button style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid var(--border)", background: "transparent", cursor: "pointer" }} onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12, marginBottom: 24 }}>
        {cities.map(city => (
          <div key={city} className="stat-card">
            <div className="icon-wrap" style={{ background: "#dbeafe" }}>
              <span className="material-symbols-outlined" style={{ color: "#1d4ed8", fontSize: 20 }}>location_city</span>
            </div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{stations.filter(s => s.city === city).length}</div>
            <div style={{ fontSize: 13, color: "var(--muted-foreground)", fontWeight: 600 }}>{city}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="search-bar">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
            <input placeholder="Search stations..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Station Name</th>
                <th>City</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: "center", padding: 32, color: "var(--muted-foreground)" }}>No stations found. Add your first station above.</td></tr>
              ) : filtered.map(s => (
                <tr key={s.id}>
                  <td style={{ color: "var(--muted-foreground)", width: 50 }}>{s.id}</td>
                  <td style={{ fontWeight: 600 }}>{s.name}</td>
                  <td><span className="badge badge-blue">{s.city}</span></td>
                  <td>
                    <button onClick={() => handleDelete(s.id)} style={{ padding: "4px 10px", borderRadius: 6, border: "none", background: "#fee2e2", color: "#dc2626", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

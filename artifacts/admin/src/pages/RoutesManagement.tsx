import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Station { id: number; name: string; city: string; }
interface Route {
  id: number;
  name: string;
  fromCity: string;
  toCity: string;
  fromStationId: number | null;
  toStationId: number | null;
  price: number;
  durationMinutes: number;
  loadingMinutes: number;
  active: boolean;
}

const EMPTY = { name: "", fromCity: "", toCity: "", fromStationId: null as number | null, toStationId: null as number | null, price: "", durationMinutes: "", loadingMinutes: "15" };

export default function RoutesManagement() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([api.getRoutes(), api.getStations()])
      .then(([r, s]) => { setRoutes(r); setStations(s); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m > 0 ? m + "m" : ""}`.trim() : `${m}m`;
  };

  const handleAdd = async () => {
    if (!form.fromCity || !form.toCity || !form.price || !form.durationMinutes) {
      setError("From city, to city, price, and travel duration are required."); return;
    }
    setSaving(true); setError("");
    try {
      await api.createRoute({
        name: form.name || undefined,
        fromCity: form.fromCity,
        toCity: form.toCity,
        fromStationId: form.fromStationId ?? null,
        toStationId: form.toStationId ?? null,
        price: parseInt(form.price),
        durationMinutes: parseInt(form.durationMinutes),
        loadingMinutes: parseInt(form.loadingMinutes || "15"),
      });
      setShowAdd(false); setForm(EMPTY); load();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Error"); }
    finally { setSaving(false); }
  };

  const toggleActive = async (route: Route) => {
    try { await api.updateRoute(route.id, { active: !route.active }); load(); } catch { }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this route? All associated trips will also need to be deleted.")) return;
    try { await api.deleteRoute(id); load(); } catch { alert("Cannot delete route — it may have linked trips."); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Route Management</div>
          <div className="page-subtitle">{routes.length} routes configured</div>
        </div>
        <button className="btn-primary" onClick={() => { setShowAdd(true); setError(""); }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
          New Route
        </button>
      </div>

      {showAdd && (
        <div className="card" style={{ padding: 24, marginBottom: 24, border: "2px solid var(--primary)" }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>New Route</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Route Name (optional)</label>
              <input className="form-input" placeholder="e.g. Nakla ↔ Mehwar" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>From City *</label>
              <input className="form-input" placeholder="Departure city" value={form.fromCity} onChange={e => setForm(f => ({ ...f, fromCity: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>To City *</label>
              <input className="form-input" placeholder="Destination city" value={form.toCity} onChange={e => setForm(f => ({ ...f, toCity: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>From Station</label>
              <select className="form-input" value={form.fromStationId ?? ""} onChange={e => setForm(f => ({ ...f, fromStationId: e.target.value ? parseInt(e.target.value) : null }))}>
                <option value="">-- Select Station --</option>
                {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.city})</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>To Station</label>
              <select className="form-input" value={form.toStationId ?? ""} onChange={e => setForm(f => ({ ...f, toStationId: e.target.value ? parseInt(e.target.value) : null }))}>
                <option value="">-- Select Station --</option>
                {stations.map(s => <option key={s.id} value={s.id}>{s.name} ({s.city})</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Ticket Price (EGP) *</label>
              <input className="form-input" type="number" placeholder="e.g. 35" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Travel Duration (mins) *</label>
              <input className="form-input" type="number" placeholder="e.g. 30" value={form.durationMinutes} onChange={e => setForm(f => ({ ...f, durationMinutes: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Loading Time (mins)</label>
              <input className="form-input" type="number" placeholder="15" value={form.loadingMinutes} onChange={e => setForm(f => ({ ...f, loadingMinutes: e.target.value }))} />
            </div>
          </div>
          {form.durationMinutes && form.loadingMinutes && (
            <div style={{ background: "#eff6ff", borderRadius: 8, padding: "10px 16px", marginBottom: 16, fontSize: 13 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 16, verticalAlign: "middle", color: "#2563eb", marginRight: 8 }}>info</span>
              <strong>Total trip time:</strong> {parseInt(form.durationMinutes || "0") + parseInt(form.loadingMinutes || "0")} min
              &nbsp;({form.loadingMinutes} min loading + {form.durationMinutes} min travel)
            </div>
          )}
          {error && <div style={{ color: "var(--destructive)", fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary" onClick={handleAdd} disabled={saving}>{saving ? "Saving..." : "Create Route"}</button>
            <button style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid var(--border)", background: "transparent", cursor: "pointer" }} onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading routes...</div>
      ) : routes.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: "center", color: "var(--muted-foreground)" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: "block", marginBottom: 12 }}>alt_route</span>
          No routes yet. Create your first route above.
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
          {routes.map(route => (
            <div key={route.id} className="card" style={{ padding: 20, opacity: route.active ? 1 : 0.6 }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{route.name}</div>
                  <div style={{ fontSize: 12, color: "var(--muted-foreground)", marginTop: 2 }}>Route #{route.id}</div>
                </div>
                <span className={`badge ${route.active ? "badge-success" : "badge-danger"}`}>{route.active ? "Active" : "Inactive"}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <span className="badge badge-blue">{route.fromCity}</span>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--muted-foreground)" }}>sync_alt</span>
                <span className="badge badge-blue">{route.toCity}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
                <div style={{ background: "var(--muted)", borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ fontSize: 10, color: "var(--muted-foreground)", fontWeight: 600, marginBottom: 2 }}>PRICE</div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: "var(--primary)" }}>EGP {route.price}</div>
                </div>
                <div style={{ background: "var(--muted)", borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ fontSize: 10, color: "var(--muted-foreground)", fontWeight: 600, marginBottom: 2 }}>TRAVEL</div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{formatDuration(route.durationMinutes)}</div>
                </div>
                <div style={{ background: "var(--muted)", borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ fontSize: 10, color: "var(--muted-foreground)", fontWeight: 600, marginBottom: 2 }}>LOADING</div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{route.loadingMinutes}m</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => toggleActive(route)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "1.5px solid var(--primary)", background: "transparent", color: "var(--primary)", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                  {route.active ? "Deactivate" : "Activate"}
                </button>
                <button onClick={() => handleDelete(route.id)} style={{ padding: "7px 12px", borderRadius: 8, border: "none", background: "#fee2e2", color: "#dc2626", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

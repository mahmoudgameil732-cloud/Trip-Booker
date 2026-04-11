import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Trip {
  id: number;
  departureTime: string;
  arrivalTime: string | null;
  shiftPeriod: string | null;
  vehicleLabel: string | null;
  direction: string | null;
  status: string;
  totalSeats: number;
  routeId: number;
  routeName: string;
  fromCity: string;
  toCity: string;
  price: number;
  durationMinutes: number;
  loadingMinutes: number;
  driverName: string | null;
}

interface Route { id: number; name: string; fromCity: string; toCity: string; durationMinutes: number; loadingMinutes: number; }

const STATUS_CONFIG: Record<string, { badge: string; label: string }> = {
  scheduled: { badge: "badge-blue", label: "Scheduled" },
  active: { badge: "badge-warning", label: "Active" },
  completed: { badge: "badge-success", label: "Completed" },
  cancelled: { badge: "badge-danger", label: "Cancelled" },
};

function fmt(t: string | null | undefined) {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

const EMPTY_FORM = { routeId: "", departureTime: "", shiftPeriod: "morning", vehicleLabel: "", direction: "forward", totalSeats: "14" };

export default function TripManagement() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [shiftFilter, setShiftFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([api.getTrips(), api.getRoutes()])
      .then(([t, r]) => { setTrips(t); setRoutes(r); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = trips.filter(t => {
    const matchStatus = filter === "all" || t.status === filter;
    const matchShift = shiftFilter === "all" || t.shiftPeriod === shiftFilter;
    const matchSearch = !search || (t.routeName ?? "").toLowerCase().includes(search.toLowerCase()) || (t.fromCity ?? "").toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchShift && matchSearch;
  });

  const handleAdd = async () => {
    if (!form.routeId || !form.departureTime) { setError("Route and departure time are required"); return; }
    setSaving(true); setError("");
    try {
      await api.createTrip({
        routeId: parseInt(form.routeId),
        departureTime: form.departureTime,
        shiftPeriod: form.shiftPeriod,
        vehicleLabel: form.vehicleLabel || undefined,
        direction: form.direction,
        totalSeats: parseInt(form.totalSeats),
      });
      setShowAdd(false); setForm(EMPTY_FORM); load();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Error"); }
    finally { setSaving(false); }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try { await api.updateTrip(id, { status }); load(); } catch { }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this trip?")) return;
    try { await api.deleteTrip(id); load(); } catch { }
  };

  const selectedRoute = routes.find(r => String(r.id) === form.routeId);
  const previewArrival = (() => {
    if (!selectedRoute || !form.departureTime) return null;
    const [h, m] = form.departureTime.split(":").map(Number);
    const total = h * 60 + m + selectedRoute.durationMinutes + selectedRoute.loadingMinutes;
    const arrH = Math.floor(total / 60) % 24;
    const arrM = total % 60;
    return `${String(arrH).padStart(2, "0")}:${String(arrM).padStart(2, "0")}`;
  })();

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Trip Management</div>
          <div className="page-subtitle">{trips.length} total trips</div>
        </div>
        <button className="btn-primary" onClick={() => { setShowAdd(true); setError(""); }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
          Add Single Trip
        </button>
      </div>

      {showAdd && (
        <div className="card" style={{ padding: 24, marginBottom: 24, border: "2px solid var(--primary)" }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>New Trip</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Route *</label>
              <select className="form-input" value={form.routeId} onChange={e => setForm(f => ({ ...f, routeId: e.target.value }))}>
                <option value="">-- Select Route --</option>
                {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Departure Time *</label>
              <input className="form-input" type="time" value={form.departureTime} onChange={e => setForm(f => ({ ...f, departureTime: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Arrival Time (auto-calculated)</label>
              <input className="form-input" value={previewArrival ? fmt(previewArrival) : "Select route & time..."} readOnly style={{ background: "var(--muted)", color: "var(--muted-foreground)" }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Shift</label>
              <select className="form-input" value={form.shiftPeriod} onChange={e => setForm(f => ({ ...f, shiftPeriod: e.target.value }))}>
                <option value="morning">Morning</option>
                <option value="evening">Evening</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Vehicle Label</label>
              <input className="form-input" placeholder="e.g. Vehicle 1" value={form.vehicleLabel} onChange={e => setForm(f => ({ ...f, vehicleLabel: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Direction</label>
              <select className="form-input" value={form.direction} onChange={e => setForm(f => ({ ...f, direction: e.target.value }))}>
                <option value="forward">Forward (A→B)</option>
                <option value="return">Return (B→A)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Total Seats</label>
              <input className="form-input" type="number" value={form.totalSeats} onChange={e => setForm(f => ({ ...f, totalSeats: e.target.value }))} />
            </div>
          </div>
          {error && <div style={{ color: "var(--destructive)", fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary" onClick={handleAdd} disabled={saving}>{saving ? "Saving..." : "Create Trip"}</button>
            <button style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid var(--border)", background: "transparent", cursor: "pointer" }} onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
          <input placeholder="Search route or city..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["all", "morning", "evening"].map(s => (
            <button key={s} onClick={() => setShiftFilter(s)} style={{ padding: "7px 12px", borderRadius: 8, border: "1.5px solid", fontSize: 12, fontWeight: 600, cursor: "pointer", background: shiftFilter === s ? "var(--primary)" : "transparent", color: shiftFilter === s ? "#fff" : "var(--primary)", borderColor: "var(--primary)" }}>
              {s === "all" ? "All Shifts" : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {["all", "scheduled", "active", "completed", "cancelled"].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: "7px 12px", borderRadius: 8, border: "1.5px solid", fontSize: 12, fontWeight: 600, cursor: "pointer", background: filter === f ? "#1e40af" : "transparent", color: filter === f ? "#fff" : "#1e40af", borderColor: "#1e40af" }}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading trips...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "var(--muted-foreground)" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40, display: "block", marginBottom: 12 }}>event_busy</span>
            No trips found. Use Shift Scheduling to auto-generate trips, or add individual trips above.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Route</th>
                <th>Shift</th>
                <th>Vehicle</th>
                <th>Departure</th>
                <th>Arrival</th>
                <th>Direction</th>
                <th>Seats</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(trip => {
                const sc = STATUS_CONFIG[trip.status] ?? { badge: "badge-blue", label: trip.status };
                return (
                  <tr key={trip.id}>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{trip.fromCity} ↔ {trip.toCity}</div>
                      <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>EGP {trip.price}</div>
                    </td>
                    <td><span className="badge badge-blue" style={{ textTransform: "capitalize" }}>{trip.shiftPeriod ?? "—"}</span></td>
                    <td style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{trip.vehicleLabel ?? "—"}</td>
                    <td style={{ fontWeight: 700 }}>{fmt(trip.departureTime)}</td>
                    <td style={{ fontWeight: 700, color: "#059669" }}>{fmt(trip.arrivalTime)}</td>
                    <td style={{ fontSize: 12 }}>{trip.direction === "return" ? "B→A" : "A→B"}</td>
                    <td style={{ fontSize: 12 }}>{trip.totalSeats}</td>
                    <td><span className={`badge ${sc.badge}`}>{sc.label}</span></td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        <select value={trip.status} onChange={e => handleStatusChange(trip.id, e.target.value)} style={{ padding: "3px 6px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 11, cursor: "pointer" }}>
                          {["scheduled", "active", "completed", "cancelled"].map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button onClick={() => handleDelete(trip.id)} style={{ padding: "3px 8px", borderRadius: 6, border: "none", background: "#fee2e2", color: "#dc2626", cursor: "pointer", fontSize: 11 }}>✕</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

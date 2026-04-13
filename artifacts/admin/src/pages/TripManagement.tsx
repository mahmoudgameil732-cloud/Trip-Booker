import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Trip {
  id: number;
  departureDate: string | null;
  departureTime: string;
  arrivalTime: string | null;
  shiftPeriod: string | null;
  vehicleLabel: string | null;
  direction: string | null;
  status: string;
  totalSeats: number;
  bookedSeats: number;
  availableSeats: number;
  routeId: number;
  driverId: number | null;
  shiftRequestId: number | null;
  shiftTemplateId: number | null;
  routeName: string;
  fromCity: string;
  toCity: string;
  price: number;
  durationMinutes: number;
  loadingMinutes: number;
  driverName: string | null;
  driverPhone: string | null;
  createdAt: string;
}

interface Route { id: number; name: string; fromCity: string; toCity: string; durationMinutes: number; loadingMinutes: number; }

const STATUS_CONFIG: Record<string, { badge: string; label: string }> = {
  scheduled:   { badge: "badge-blue",    label: "Scheduled" },
  confirmed:   { badge: "badge-green",   label: "Confirmed" },
  in_progress: { badge: "badge-warning", label: "In Progress" },
  active:      { badge: "badge-warning", label: "Active" },
  arrived:     { badge: "badge-purple",  label: "Arrived" },
  completed:   { badge: "badge-success", label: "Completed" },
  cancelled:   { badge: "badge-danger",  label: "Cancelled" },
};

const ALL_STATUSES = ["scheduled", "confirmed", "in_progress", "active", "arrived", "completed", "cancelled"];
const ALL_SHIFTS = ["morning", "afternoon", "night"];
const ALL_DIRECTIONS = ["forward", "return"];

function fmt(t: string | null | undefined) {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

const EMPTY_FORM = { routeId: "", departureDate: "", departureTime: "", shiftPeriod: "morning", vehicleLabel: "", direction: "forward", totalSeats: "14" };

export default function TripManagement() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterShift, setFilterShift] = useState("all");
  const [filterRoute, setFilterRoute] = useState("all");
  const [filterDriver, setFilterDriver] = useState("all");
  const [filterDirection, setFilterDirection] = useState("all");
  const [sortBy, setSortBy] = useState<"time" | "route" | "status" | "seats">("time");

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editStatus, setEditStatus] = useState("");

  const load = () => {
    setLoading(true);
    Promise.all([api.getTrips(), api.getRoutes()])
      .then(([t, r]) => { setTrips(t); setRoutes(r); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  // Unique driver names for filter
  const uniqueDrivers = Array.from(new Set(trips.map(t => t.driverName).filter(Boolean))) as string[];

  const filtered = trips
    .filter(t => {
      const matchStatus = filterStatus === "all" || t.status === filterStatus;
      const matchShift = filterShift === "all" || t.shiftPeriod === filterShift;
      const matchRoute = filterRoute === "all" || String(t.routeId) === filterRoute;
      const matchDriver = filterDriver === "all" || t.driverName === filterDriver;
      const matchDir = filterDirection === "all" || t.direction === filterDirection;
      const matchSearch = !search || [t.routeName, t.fromCity, t.toCity, t.driverName].some(v => (v ?? "").toLowerCase().includes(search.toLowerCase()));
      return matchStatus && matchShift && matchRoute && matchDriver && matchDir && matchSearch;
    })
    .sort((a, b) => {
      if (sortBy === "time") return (a.departureTime ?? "").localeCompare(b.departureTime ?? "");
      if (sortBy === "route") return (a.routeName ?? "").localeCompare(b.routeName ?? "");
      if (sortBy === "status") return a.status.localeCompare(b.status);
      if (sortBy === "seats") return b.bookedSeats - a.bookedSeats;
      return 0;
    });

  const handleAdd = async () => {
    if (!form.routeId || !form.departureTime) { setError("Route and departure time are required"); return; }
    setSaving(true); setError("");
    try {
      await api.createTrip({
        routeId: parseInt(form.routeId),
        departureDate: form.departureDate || undefined,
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
    if (!confirm("Delete this trip? This will also delete associated bookings.")) return;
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

  const stats = {
    total: trips.length,
    scheduled: trips.filter(t => t.status === "scheduled").length,
    active: trips.filter(t => t.status === "active").length,
    fromApprovedShift: trips.filter(t => t.shiftRequestId !== null).length,
    totalBookedSeats: trips.reduce((s, t) => s + (t.bookedSeats ?? 0), 0),
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Trip Management</div>
          <div className="page-subtitle">
            {stats.total} total · {stats.scheduled} scheduled · {stats.active} active · {stats.fromApprovedShift} from driver shifts
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn-secondary" onClick={load} style={{ gap: 6 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
            Refresh
          </button>
          <button className="btn-primary" onClick={() => { setShowAdd(true); setError(""); }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            Add Trip
          </button>
        </div>
      </div>

      {/* Add Trip Form */}
      {showAdd && (
        <div className="card" style={{ padding: 24, marginBottom: 24, border: "2px solid var(--primary)" }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>New Trip</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 16 }}>
            <div>
              <label className="field-label">Route *</label>
              <select className="form-input" value={form.routeId} onChange={e => setForm(f => ({ ...f, routeId: e.target.value }))}>
                <option value="">-- Select Route --</option>
                {routes.map(r => <option key={r.id} value={r.id}>{r.name} ({r.fromCity} → {r.toCity})</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">Departure Date</label>
              <input className="form-input" type="date" value={form.departureDate} onChange={e => setForm(f => ({ ...f, departureDate: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">Departure Time *</label>
              <input className="form-input" type="time" value={form.departureTime} onChange={e => setForm(f => ({ ...f, departureTime: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">Arrival Time (auto-calculated)</label>
              <input className="form-input" value={previewArrival ? fmt(previewArrival) : "Select route & time..."} readOnly style={{ background: "var(--muted)", color: "var(--muted-foreground)" }} />
            </div>
            <div>
              <label className="field-label">Shift Period</label>
              <select className="form-input" value={form.shiftPeriod} onChange={e => setForm(f => ({ ...f, shiftPeriod: e.target.value }))}>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="night">Night</option>
              </select>
            </div>
            <div>
              <label className="field-label">Vehicle Label</label>
              <input className="form-input" placeholder="e.g. Vehicle 1" value={form.vehicleLabel} onChange={e => setForm(f => ({ ...f, vehicleLabel: e.target.value }))} />
            </div>
            <div>
              <label className="field-label">Direction</label>
              <select className="form-input" value={form.direction} onChange={e => setForm(f => ({ ...f, direction: e.target.value }))}>
                <option value="forward">Forward (A→B)</option>
                <option value="return">Return (B→A)</option>
              </select>
            </div>
            <div>
              <label className="field-label">Total Seats</label>
              <input className="form-input" type="number" value={form.totalSeats} onChange={e => setForm(f => ({ ...f, totalSeats: e.target.value }))} />
            </div>
          </div>
          {error && <div style={{ color: "var(--destructive)", fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary" onClick={handleAdd} disabled={saving}>{saving ? "Saving..." : "Create Trip"}</button>
            <button className="btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
          <input placeholder="Search route, city, or driver..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <select className="form-input" value={filterRoute} onChange={e => setFilterRoute(e.target.value)} style={{ height: 38, fontSize: 13 }}>
          <option value="all">All Routes</option>
          {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>

        <select className="form-input" value={filterDriver} onChange={e => setFilterDriver(e.target.value)} style={{ height: 38, fontSize: 13 }}>
          <option value="all">All Drivers</option>
          {uniqueDrivers.map(d => <option key={d} value={d}>{d}</option>)}
          <option value="">No Driver</option>
        </select>

        <select className="form-input" value={filterDirection} onChange={e => setFilterDirection(e.target.value)} style={{ height: 38, fontSize: 13 }}>
          <option value="all">Both Directions</option>
          <option value="forward">Forward (A→B)</option>
          <option value="return">Return (B→A)</option>
        </select>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 4 }}>
          {["all", ...ALL_SHIFTS].map(s => (
            <button key={s} onClick={() => setFilterShift(s)} style={{ padding: "6px 12px", borderRadius: 8, border: "1.5px solid", fontSize: 12, fontWeight: 600, cursor: "pointer", background: filterShift === s ? "var(--primary)" : "transparent", color: filterShift === s ? "#fff" : "var(--primary)", borderColor: "var(--primary)" }}>
              {s === "all" ? "All Shifts" : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {["all", ...ALL_STATUSES].map(f => (
            <button key={f} onClick={() => setFilterStatus(f)} style={{ padding: "6px 12px", borderRadius: 8, border: "1.5px solid", fontSize: 12, fontWeight: 600, cursor: "pointer", background: filterStatus === f ? "#1e40af" : "transparent", color: filterStatus === f ? "#fff" : "#1e40af", borderColor: "#1e40af" }}>
              {f === "all" ? "All Status" : (STATUS_CONFIG[f]?.label ?? f)}
            </button>
          ))}
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: "var(--muted-foreground)" }}>Sort:</span>
          <select className="form-input" value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} style={{ height: 34, fontSize: 12, padding: "4px 8px" }}>
            <option value="time">Time</option>
            <option value="route">Route</option>
            <option value="status">Status</option>
            <option value="seats">Bookings</option>
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading trips...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: "center", color: "var(--muted-foreground)" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40, display: "block", marginBottom: 12 }}>event_busy</span>
            No trips match the current filters. Try a different filter or add individual trips above.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Route</th>
                <th>Driver</th>
                <th>Shift</th>
                <th>Departure</th>
                <th>Arrival</th>
                <th>Direction</th>
                <th>Bookings</th>
                <th>Status</th>
                <th>Source</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(trip => {
                const sc = STATUS_CONFIG[trip.status] ?? { badge: "badge-blue", label: trip.status };
                const occupancy = trip.totalSeats > 0 ? Math.round((trip.bookedSeats / trip.totalSeats) * 100) : 0;
                return (
                  <tr key={trip.id}>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{trip.routeName}</div>
                      <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{trip.fromCity} → {trip.toCity} · EGP {trip.price}</div>
                    </td>
                    <td>
                      {trip.driverName ? (
                        <>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{trip.driverName}</div>
                          <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{trip.driverPhone}</div>
                        </>
                      ) : (
                        <span style={{ color: "var(--muted-foreground)", fontSize: 12 }}>Unassigned</span>
                      )}
                    </td>
                    <td><span className="badge badge-blue" style={{ textTransform: "capitalize" }}>{trip.shiftPeriod ?? "—"}</span></td>
                    <td>
                      {trip.departureDate && (
                        <div style={{ fontSize: 11, color: "var(--muted-foreground)", marginBottom: 2 }}>
                          {new Date(trip.departureDate + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
                        </div>
                      )}
                      <div style={{ fontWeight: 700 }}>{fmt(trip.departureTime)}</div>
                    </td>
                    <td style={{ fontWeight: 700, color: "#059669" }}>{fmt(trip.arrivalTime)}</td>
                    <td>
                      <span className={`badge ${trip.direction === "return" ? "badge-purple" : "badge-blue"}`}>
                        {trip.direction === "return" ? "B→A" : "A→B"}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: 13 }}>
                        <strong>{trip.bookedSeats}</strong>
                        <span style={{ color: "var(--muted-foreground)" }}>/{trip.totalSeats}</span>
                      </div>
                      <div style={{ fontSize: 10, color: occupancy > 80 ? "#dc2626" : occupancy > 50 ? "#d97706" : "#059669" }}>
                        {occupancy}% full
                      </div>
                    </td>
                    <td><span className={`badge ${sc.badge}`}>{sc.label}</span></td>
                    <td>
                      {trip.shiftRequestId ? (
                        <span className="badge badge-green" title={`Shift request #${trip.shiftRequestId}`}>
                          Driver Shift
                        </span>
                      ) : (
                        <span className="badge badge-gray">Manual</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                        <select
                          value={trip.status}
                          onChange={e => handleStatusChange(trip.id, e.target.value)}
                          style={{ padding: "3px 6px", borderRadius: 6, border: "1px solid var(--border)", fontSize: 11, cursor: "pointer" }}
                        >
                          {ALL_STATUSES.map(s => <option key={s} value={s}>{STATUS_CONFIG[s]?.label ?? s}</option>)}
                        </select>
                        <button
                          onClick={() => handleDelete(trip.id)}
                          style={{ padding: "3px 8px", borderRadius: 6, border: "none", background: "#fee2e2", color: "#dc2626", cursor: "pointer", fontSize: 11 }}
                        >✕</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {filtered.length > 0 && (
        <div style={{ padding: "12px 0", fontSize: 13, color: "var(--muted-foreground)" }}>
          Showing {filtered.length} of {trips.length} trips · {filtered.reduce((s, t) => s + t.bookedSeats, 0)} total seats booked
        </div>
      )}
    </div>
  );
}

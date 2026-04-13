import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Route {
  id: number; name: string; fromCity: string; toCity: string;
  price: number; durationMinutes: number; loadingMinutes: number;
}

interface RouteSystem {
  id: number; routeId: number; name: string;
  departureTime: string; shiftType: string; isActive: boolean;
  createdAt: string; routeName: string | null;
}

function fmt(t: string) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function ShiftManagement() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Generate Shift section ──────────────────────────────────────────────
  const [generating, setGenerating] = useState(false);
  const [genSuccess, setGenSuccess] = useState("");
  const [genError, setGenError] = useState("");
  const [form, setForm] = useState({
    routeId: "",
    shiftPeriod: "morning",
    vehicles: "4",
    tripsPerVehicle: "10",
    firstDeparture: "07:00",
    totalSeats: "14",
  });

  // ── Systems per Route section ───────────────────────────────────────────
  const [systemsRouteId, setSystemsRouteId] = useState<string>("");
  const [systems, setSystems] = useState<RouteSystem[]>([]);
  const [systemsLoading, setSystemsLoading] = useState(false);
  const [systemsError, setSystemsError] = useState("");
  const [systemsSuccess, setSystemsSuccess] = useState("");
  const [newSystem, setNewSystem] = useState({ name: "", departureTime: "07:00", shiftType: "morning" });
  const [addingSystem, setAddingSystem] = useState(false);
  const [deletingSystemId, setDeletingSystemId] = useState<number | null>(null);

  // ── Clear Old Trips ─────────────────────────────────────────────────────
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState("");
  const [clearSuccess, setClearSuccess] = useState("");
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    api.getRoutes().then(setRoutes).catch(console.error).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!systemsRouteId) { setSystems([]); return; }
    setSystemsLoading(true);
    setSystemsError("");
    api.getRouteSystems(parseInt(systemsRouteId))
      .then(setSystems)
      .catch(() => setSystemsError("Failed to load systems."))
      .finally(() => setSystemsLoading(false));
  }, [systemsRouteId]);

  const selectedRoute = routes.find(r => String(r.id) === form.routeId);
  const selectedSystemsRoute = routes.find(r => String(r.id) === systemsRouteId);

  function calcExample() {
    if (!selectedRoute || !form.firstDeparture) return null;
    const [h, m] = form.firstDeparture.split(":").map(Number);
    const total = h * 60 + m + selectedRoute.durationMinutes + selectedRoute.loadingMinutes;
    const arrH = Math.floor(total / 60) % 24;
    const arrM = total % 60;
    return {
      departure: form.firstDeparture,
      arrival: `${String(arrH).padStart(2, "0")}:${String(arrM).padStart(2, "0")}`,
    };
  }

  const example = calcExample();

  const handleGenerate = async () => {
    if (!form.routeId) { setGenError("Please select a route."); return; }
    if (!form.firstDeparture) { setGenError("Please set the first departure time."); return; }
    setGenerating(true); setGenError(""); setGenSuccess("");
    try {
      const res = await api.generateShift({
        routeId: parseInt(form.routeId),
        shiftPeriod: form.shiftPeriod,
        vehicles: parseInt(form.vehicles),
        tripsPerVehicle: parseInt(form.tripsPerVehicle),
        firstDeparture: form.firstDeparture,
        totalSeats: parseInt(form.totalSeats),
      });
      setGenSuccess(`✓ Created ${res.created} trips for the ${form.shiftPeriod} shift successfully.`);
    } catch (e: unknown) { setGenError(e instanceof Error ? e.message : "Generation failed"); }
    finally { setGenerating(false); }
  };

  const handleAddSystem = async () => {
    if (!systemsRouteId) return;
    if (!newSystem.name.trim()) { setSystemsError("System name is required."); return; }
    if (systems.length >= 4) { setSystemsError("Maximum 4 systems per route."); return; }
    setAddingSystem(true); setSystemsError(""); setSystemsSuccess("");
    try {
      await api.createRouteSystem({
        routeId: parseInt(systemsRouteId),
        name: newSystem.name.trim(),
        departureTime: newSystem.departureTime,
        shiftType: newSystem.shiftType,
      });
      setNewSystem({ name: "", departureTime: "07:00", shiftType: "morning" });
      const updated = await api.getRouteSystems(parseInt(systemsRouteId));
      setSystems(updated);
      setSystemsSuccess("System added successfully.");
      setTimeout(() => setSystemsSuccess(""), 3000);
    } catch (e: unknown) {
      setSystemsError(e instanceof Error ? e.message : "Failed to add system.");
    } finally {
      setAddingSystem(false);
    }
  };

  const handleDeleteSystem = async (id: number) => {
    setDeletingSystemId(id); setSystemsError(""); setSystemsSuccess("");
    try {
      await api.deleteRouteSystem(id);
      setSystems(prev => prev.filter(s => s.id !== id));
      setSystemsSuccess("System removed.");
      setTimeout(() => setSystemsSuccess(""), 3000);
    } catch (e: unknown) {
      setSystemsError(e instanceof Error ? e.message : "Failed to delete system.");
    } finally {
      setDeletingSystemId(null);
    }
  };

  const handleToggleSystem = async (system: RouteSystem) => {
    try {
      await api.toggleRouteSystem(system.id, !system.isActive);
      setSystems(prev => prev.map(s => s.id === system.id ? { ...s, isActive: !s.isActive } : s));
    } catch {
      setSystemsError("Failed to update system.");
    }
  };

  const handleClearOldTrips = async () => {
    setClearing(true); setClearError(""); setClearSuccess("");
    try {
      const res = await api.clearOldTrips();
      setClearSuccess(res.message || `Cleared ${res.deleted} trips.`);
      setShowClearConfirm(false);
    } catch (e: unknown) {
      setClearError(e instanceof Error ? e.message : "Failed to clear trips.");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Shift Scheduling</div>
          <div className="page-subtitle">Manage route systems and auto-generate trip schedules</div>
        </div>
      </div>

      {/* ── Systems per Route ─────────────────────────────────────────── */}
      <div className="card" style={{ padding: 28, marginBottom: 24 }}>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Systems per Route</div>
        <div style={{ fontSize: 13, color: "var(--muted-foreground)", marginBottom: 20 }}>
          Add up to 4 named systems per route — each has a departure time and a shift type (morning / evening).
          Drivers select from these when submitting shift requests.
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Route</label>
          {loading ? (
            <div style={{ padding: 10, color: "var(--muted-foreground)" }}>Loading routes...</div>
          ) : (
            <select
              className="form-input"
              value={systemsRouteId}
              onChange={e => { setSystemsRouteId(e.target.value); setSystemsError(""); setSystemsSuccess(""); }}
              style={{ maxWidth: 400 }}
            >
              <option value="">-- Select Route --</option>
              {routes.map(r => (
                <option key={r.id} value={r.id}>{r.name} ({r.fromCity} ↔ {r.toCity})</option>
              ))}
            </select>
          )}
        </div>

        {systemsRouteId && (
          <>
            {systemsLoading ? (
              <div style={{ padding: 12, color: "var(--muted-foreground)" }}>Loading systems...</div>
            ) : (
              <>
                {/* Existing Systems */}
                {systems.length === 0 ? (
                  <div style={{ padding: "12px 16px", background: "#f8fafc", borderRadius: 8, fontSize: 13, color: "var(--muted-foreground)", marginBottom: 16, border: "1px dashed var(--border)" }}>
                    No systems yet for this route. Add up to 4 below.
                  </div>
                ) : (
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", marginBottom: 8 }}>
                      {systems.length}/4 systems configured
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {systems.map(s => (
                        <div
                          key={s.id}
                          style={{
                            display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                            background: s.isActive ? "#f0f9ff" : "#f8fafc", borderRadius: 8,
                            border: `1px solid ${s.isActive ? "#bae6fd" : "var(--border)"}`,
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                            <div style={{ fontSize: 12, color: "var(--muted-foreground)", marginTop: 2 }}>
                              {fmt(s.departureTime)} · <span style={{ textTransform: "capitalize" }}>{s.shiftType}</span> shift
                            </div>
                          </div>
                          <span
                            className={s.isActive ? "badge-green" : "badge-warning"}
                            style={{ fontSize: 11, cursor: "pointer" }}
                            onClick={() => handleToggleSystem(s)}
                            title="Click to toggle active/inactive"
                          >
                            {s.isActive ? "Active" : "Inactive"}
                          </span>
                          <button
                            className="btn-danger"
                            onClick={() => handleDeleteSystem(s.id)}
                            disabled={deletingSystemId === s.id}
                            style={{ padding: "5px 12px", fontSize: 12 }}
                          >
                            {deletingSystemId === s.id ? "..." : "Remove"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Add New System Form */}
                {systems.length < 4 && (
                  <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Add New System</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 140px 160px auto", gap: 10, alignItems: "end" }}>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 4 }}>System Name *</label>
                        <input
                          className="form-input"
                          placeholder="e.g. System 1, Northern System..."
                          value={newSystem.name}
                          onChange={e => setNewSystem(s => ({ ...s, name: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 4 }}>Departure Time *</label>
                        <input
                          className="form-input"
                          type="time"
                          value={newSystem.departureTime}
                          onChange={e => setNewSystem(s => ({ ...s, departureTime: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 4 }}>Shift Type *</label>
                        <select
                          className="form-input"
                          value={newSystem.shiftType}
                          onChange={e => setNewSystem(s => ({ ...s, shiftType: e.target.value }))}
                        >
                          <option value="morning">🌅 Morning</option>
                          <option value="evening">🌆 Evening</option>
                        </select>
                      </div>
                      <div>
                        <button
                          className="btn-primary"
                          onClick={handleAddSystem}
                          disabled={addingSystem || !newSystem.name.trim()}
                          style={{ padding: "9px 18px", whiteSpace: "nowrap" }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
                          {addingSystem ? "Adding..." : "Add System"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {systems.length >= 4 && (
                  <div style={{ padding: "10px 14px", background: "#fef3c7", borderRadius: 8, fontSize: 13, color: "#92400e", marginTop: 8 }}>
                    ⚠ Maximum of 4 systems reached for this route. Remove one before adding more.
                  </div>
                )}
              </>
            )}

            {systemsError && <div style={{ padding: "10px 14px", background: "#fee2e2", borderRadius: 8, color: "#dc2626", fontSize: 13, marginTop: 12 }}>{systemsError}</div>}
            {systemsSuccess && <div style={{ padding: "10px 14px", background: "#d1fae5", borderRadius: 8, color: "#065f46", fontSize: 13, marginTop: 12 }}>{systemsSuccess}</div>}
          </>
        )}
      </div>

      {/* ── Generate Shift Schedule ────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 24, alignItems: "start", marginBottom: 24 }}>
        <div className="card" style={{ padding: 28 }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20 }}>Generate Shift Schedule</div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Route *</label>
              {loading ? <div style={{ padding: 10, color: "var(--muted-foreground)" }}>Loading routes...</div> : routes.length === 0 ? (
                <div style={{ padding: "10px 14px", background: "#fef3c7", borderRadius: 8, fontSize: 13, color: "#92400e" }}>
                  No routes found. Create routes in Route Management first.
                </div>
              ) : (
                <select className="form-input" value={form.routeId} onChange={e => setForm(f => ({ ...f, routeId: e.target.value }))}>
                  <option value="">-- Select Route --</option>
                  {routes.map(r => <option key={r.id} value={r.id}>{r.name} ({r.fromCity} ↔ {r.toCity})</option>)}
                </select>
              )}
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Shift Period</label>
              <select className="form-input" value={form.shiftPeriod} onChange={e => setForm(f => ({ ...f, shiftPeriod: e.target.value }))}>
                <option value="morning">🌅 Morning Shift</option>
                <option value="afternoon">🌆 Afternoon Shift</option>
                <option value="night">🌙 Night Shift</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>First Departure Time</label>
              <input className="form-input" type="time" value={form.firstDeparture} onChange={e => setForm(f => ({ ...f, firstDeparture: e.target.value }))} />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Number of Vehicles</label>
              <input className="form-input" type="number" min="1" max="20" value={form.vehicles} onChange={e => setForm(f => ({ ...f, vehicles: e.target.value }))} />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Trips per Vehicle</label>
              <input className="form-input" type="number" min="1" max="30" value={form.tripsPerVehicle} onChange={e => setForm(f => ({ ...f, tripsPerVehicle: e.target.value }))} />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>Seats per Vehicle</label>
              <input className="form-input" type="number" min="1" max="60" value={form.totalSeats} onChange={e => setForm(f => ({ ...f, totalSeats: e.target.value }))} />
            </div>
          </div>

          {genError && <div style={{ padding: "10px 14px", background: "#fee2e2", borderRadius: 8, color: "#dc2626", fontSize: 13, marginBottom: 16 }}>{genError}</div>}
          {genSuccess && <div style={{ padding: "10px 14px", background: "#d1fae5", borderRadius: 8, color: "#065f46", fontSize: 13, marginBottom: 16 }}>{genSuccess}</div>}

          <button className="btn-primary" onClick={handleGenerate} disabled={generating || !form.routeId} style={{ width: "100%", justifyContent: "center", padding: "13px 0" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>schedule</span>
            {generating ? "Generating..." : `Generate ${form.shiftPeriod.charAt(0).toUpperCase() + form.shiftPeriod.slice(1)} Shift — ${form.vehicles} vehicles × ${form.tripsPerVehicle} trips each`}
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {selectedRoute && (
            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Route Info</div>
              {[
                ["Route", `${selectedRoute.fromCity} ↔ ${selectedRoute.toCity}`],
                ["Travel time", `${selectedRoute.durationMinutes} min`],
                ["Loading time", `${selectedRoute.loadingMinutes} min`],
                ["Total per trip", `${selectedRoute.durationMinutes + selectedRoute.loadingMinutes} min`],
                ["Ticket price", `EGP ${selectedRoute.price}`],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, color: "var(--muted-foreground)" }}>{k}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{v}</span>
                </div>
              ))}
            </div>
          )}

          {example && selectedRoute && (
            <div className="card" style={{ padding: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>First Trip Preview</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#eff6ff", borderRadius: 10, padding: "14px 16px" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "var(--primary)" }}>{fmt(example.departure)}</div>
                  <div style={{ fontSize: 11, color: "var(--muted-foreground)", fontWeight: 600, marginTop: 2 }}>{selectedRoute.fromCity}</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <span className="material-symbols-outlined" style={{ color: "var(--muted-foreground)", fontSize: 22 }}>east</span>
                  <div style={{ fontSize: 10, color: "var(--muted-foreground)" }}>{selectedRoute.durationMinutes + selectedRoute.loadingMinutes} min</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "var(--primary)" }}>{fmt(example.arrival)}</div>
                  <div style={{ fontSize: 11, color: "var(--muted-foreground)", fontWeight: 600, marginTop: 2 }}>{selectedRoute.toCity}</div>
                </div>
              </div>
            </div>
          )}

          <div className="card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>How generation works</div>
            {[
              ["directions_bus", "Vehicles stagger their start times evenly across the shift"],
              ["sync_alt", "Odd trips go A→B (forward), even trips go B→A (return)"],
              ["schedule", "Arrival = Departure + Loading + Travel time"],
              ["confirmation_number", "All trips carry the route's ticket price"],
            ].map(([icon, text]) => (
              <div key={icon} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 10 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--primary)", flexShrink: 0 }}>{icon}</span>
                <span style={{ fontSize: 13, color: "var(--muted-foreground)", lineHeight: 1.4 }}>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Clear All Old Trips ────────────────────────────────────────── */}
      <div className="card" style={{ padding: 24, borderColor: "#fecaca" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#dc2626" }}>Clear Old Trips</div>
            <div style={{ fontSize: 13, color: "var(--muted-foreground)", marginTop: 4 }}>
              Removes all completed, cancelled, and trips not linked to an active driver shift.
              This action cannot be undone.
            </div>
          </div>
          {!showClearConfirm ? (
            <button
              className="btn-danger"
              onClick={() => { setShowClearConfirm(true); setClearError(""); setClearSuccess(""); }}
              style={{ padding: "9px 20px", whiteSpace: "nowrap" }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete_sweep</span>
              Clear All Old Trips
            </button>
          ) : (
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span style={{ fontSize: 13, color: "#dc2626", fontWeight: 600 }}>Are you sure?</span>
              <button
                className="btn-danger"
                onClick={handleClearOldTrips}
                disabled={clearing}
                style={{ padding: "8px 16px" }}
              >
                {clearing ? "Clearing..." : "Yes, Clear Trips"}
              </button>
              <button
                className="btn-secondary"
                onClick={() => setShowClearConfirm(false)}
                disabled={clearing}
                style={{ padding: "8px 16px" }}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
        {clearError && <div style={{ padding: "10px 14px", background: "#fee2e2", borderRadius: 8, color: "#dc2626", fontSize: 13, marginTop: 12 }}>{clearError}</div>}
        {clearSuccess && <div style={{ padding: "10px 14px", background: "#d1fae5", borderRadius: 8, color: "#065f46", fontSize: 13, marginTop: 12 }}>{clearSuccess}</div>}
      </div>
    </div>
  );
}

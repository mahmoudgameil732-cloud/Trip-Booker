import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Route {
  id: number; name: string; fromCity: string; toCity: string;
  price: number; durationMinutes: number; loadingMinutes: number;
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
  const [generating, setGenerating] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    routeId: "",
    shiftPeriod: "morning",
    vehicles: "4",
    tripsPerVehicle: "10",
    firstDeparture: "07:00",
    totalSeats: "14",
  });

  useEffect(() => {
    api.getRoutes().then(setRoutes).catch(console.error).finally(() => setLoading(false));
  }, []);

  const selectedRoute = routes.find(r => String(r.id) === form.routeId);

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
    if (!form.routeId) { setError("Please select a route."); return; }
    if (!form.firstDeparture) { setError("Please set the first departure time."); return; }
    setGenerating(true); setError(""); setSuccess("");
    try {
      const res = await api.generateShift({
        routeId: parseInt(form.routeId),
        shiftPeriod: form.shiftPeriod,
        vehicles: parseInt(form.vehicles),
        tripsPerVehicle: parseInt(form.tripsPerVehicle),
        firstDeparture: form.firstDeparture,
        totalSeats: parseInt(form.totalSeats),
      });
      setSuccess(`✓ Created ${res.created} trips for the ${form.shiftPeriod} shift successfully.`);
    } catch (e: unknown) { setError(e instanceof Error ? e.message : "Generation failed"); }
    finally { setGenerating(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Shift Scheduling</div>
          <div className="page-subtitle">Auto-generate trip schedules with computed arrival times</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 24, alignItems: "start" }}>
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
                <option value="evening">🌆 Evening Shift</option>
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

          {error && <div style={{ padding: "10px 14px", background: "#fee2e2", borderRadius: 8, color: "#dc2626", fontSize: 13, marginBottom: 16 }}>{error}</div>}
          {success && <div style={{ padding: "10px 14px", background: "#d1fae5", borderRadius: 8, color: "#065f46", fontSize: 13, marginBottom: 16 }}>{success}</div>}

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
    </div>
  );
}

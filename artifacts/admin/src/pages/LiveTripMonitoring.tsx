import { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";

export default function LiveTripMonitoring() {
  const [trips, setTrips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = () => {
    api.getTrips()
      .then(data => { setTrips(data); setLastRefresh(new Date()); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
    intervalRef.current = setInterval(refresh, 15000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const activeTrips = trips.filter(t => t.status === "active");
  const scheduledTrips = trips.filter(t => t.status === "scheduled").slice(0, 5);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Live Trip Monitoring</div>
          <div className="page-subtitle">Real-time trip status · Auto-refreshes every 15s</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>Last: {lastRefresh.toLocaleTimeString()}</div>
          <button className="btn-outline" onClick={refresh} style={{ padding: "6px 12px", fontSize: 13 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>refresh</span>
            Refresh
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
        {[
          { label: "Active Trips", count: trips.filter(t => t.status === "active").length, color: "#fef9c3", iconColor: "#a16207", icon: "local_shipping" },
          { label: "Scheduled", count: trips.filter(t => t.status === "scheduled").length, color: "#dbeafe", iconColor: "#1d4ed8", icon: "schedule" },
          { label: "Completed Today", count: trips.filter(t => t.status === "completed").length, color: "#dcfce7", iconColor: "#15803d", icon: "check_circle" },
          { label: "Cancelled", count: trips.filter(t => t.status === "cancelled").length, color: "#fee2e2", iconColor: "#dc2626", icon: "cancel" },
        ].map(c => (
          <div key={c.label} className="stat-card">
            <div className="icon-wrap" style={{ background: c.color }}>
              <span className="material-symbols-outlined" style={{ color: c.iconColor, fontSize: 20 }}>{c.icon}</span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{c.count}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)" }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 10, height: 10, background: "#22c55e", borderRadius: "50%", animation: "pulse 2s infinite" }} />
          <span style={{ fontWeight: 700, fontSize: 15 }}>Active Trips ({activeTrips.length})</span>
        </div>
        {loading ? (
          <div style={{ padding: 32, textAlign: "center", color: "var(--muted-foreground)" }}>Loading...</div>
        ) : activeTrips.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: "var(--muted-foreground)" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 36, display: "block", marginBottom: 8 }}>directions_bus</span>
            No active trips right now
          </div>
        ) : (
          <div style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {activeTrips.map(t => (
              <div key={t.id} style={{ background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 10, padding: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20, color: "#15803d" }}>directions_bus</span>
                  <span style={{ fontWeight: 700, color: "#15803d" }}>{t.routeName}</span>
                  <span className="badge badge-success" style={{ marginLeft: "auto" }}>Active</span>
                </div>
                <div style={{ fontSize: 13, color: "#166534", marginBottom: 4 }}>{t.fromCity} → {t.toCity}</div>
                <div style={{ fontSize: 13 }}>Driver: <strong>{t.driverName || "Unassigned"}</strong></div>
                <div style={{ fontSize: 13 }}>Departure: <strong>{t.departureTime}</strong></div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 15 }}>Upcoming Scheduled Trips</div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Route</th>
              <th>Departure</th>
              <th>Driver</th>
              <th>Seats</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            {scheduledTrips.map(t => (
              <tr key={t.id}>
                <td>
                  <div style={{ fontWeight: 600 }}>{t.routeName}</div>
                  <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{t.fromCity} → {t.toCity}</div>
                </td>
                <td style={{ fontWeight: 600 }}>{t.departureTime}</td>
                <td style={{ fontSize: 13 }}>{t.driverName || <span style={{ color: "var(--muted-foreground)" }}>Unassigned</span>}</td>
                <td style={{ fontWeight: 600 }}>{t.totalSeats}</td>
                <td style={{ fontWeight: 700 }}>EGP {t.price}</td>
              </tr>
            ))}
            {scheduledTrips.length === 0 && (
              <tr><td colSpan={5} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 24 }}>No scheduled trips</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

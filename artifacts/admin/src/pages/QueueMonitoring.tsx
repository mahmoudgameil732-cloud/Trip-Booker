import { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";

interface QueueItem {
  id: number;
  position: number;
  status: string;
  station: string;
  joinedAt: string;
  driverName: string;
  driverPhone: string;
  vehicleType: string;
  vehicleNumber: string;
}

const STATUS_CONFIG: Record<string, { label: string; badge: string }> = {
  in_queue: { label: "In Queue", badge: "badge-blue" },
  loading: { label: "Loading", badge: "badge-warning" },
  departed: { label: "Departed", badge: "badge-success" },
  idle: { label: "Idle", badge: "badge-gray" },
};

export default function QueueMonitoring() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = () => {
    api.getQueue().then(data => {
      setQueue(data);
      setLastRefresh(new Date());
    }).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
    intervalRef.current = setInterval(refresh, 10000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const stations = [...new Set(queue.map(q => q.station))];

  const initials = (name: string) => name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "??";

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Queue Monitoring</div>
          <div className="page-subtitle">Live driver queue at stations · Auto-refreshes every 10s</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>
            Last: {lastRefresh.toLocaleTimeString()}
          </div>
          <button className="btn-outline" onClick={refresh} style={{ padding: "6px 12px", fontSize: 13 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>refresh</span>
            Refresh
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12, marginBottom: 24 }}>
        <div className="stat-card">
          <div className="icon-wrap" style={{ background: "#dbeafe" }}>
            <span className="material-symbols-outlined" style={{ color: "#1d4ed8", fontSize: 20 }}>queue</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{queue.filter(q => q.status === "in_queue").length}</div>
          <div style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 600 }}>In Queue</div>
        </div>
        <div className="stat-card">
          <div className="icon-wrap" style={{ background: "#fef9c3" }}>
            <span className="material-symbols-outlined" style={{ color: "#a16207", fontSize: 20 }}>local_shipping</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{queue.filter(q => q.status === "loading").length}</div>
          <div style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 600 }}>Loading</div>
        </div>
        <div className="stat-card">
          <div className="icon-wrap" style={{ background: "#dcfce7" }}>
            <span className="material-symbols-outlined" style={{ color: "#15803d", fontSize: 20 }}>directions_bus</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{queue.filter(q => q.status === "departed").length}</div>
          <div style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 600 }}>Departed</div>
        </div>
        <div className="stat-card">
          <div className="icon-wrap" style={{ background: "#f1f5f9" }}>
            <span className="material-symbols-outlined" style={{ color: "#64748b", fontSize: 20 }}>location_on</span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>{stations.length}</div>
          <div style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 600 }}>Stations Active</div>
        </div>
      </div>

      {/* Queue by station */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 40, color: "var(--muted-foreground)" }}>Loading queue...</div>
      ) : queue.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: "center", color: "var(--muted-foreground)" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: "block", marginBottom: 12 }}>queue</span>
          <div style={{ fontWeight: 600, fontSize: 16 }}>Queue is empty</div>
          <div style={{ fontSize: 13 }}>No drivers in the queue right now</div>
        </div>
      ) : stations.map(station => {
        const stationQueue = queue.filter(q => q.station === station);
        return (
          <div key={station} className="card" style={{ marginBottom: 16 }}>
            <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
              <span className="material-symbols-outlined" style={{ color: "var(--primary)", fontSize: 20 }}>location_on</span>
              <span style={{ fontWeight: 700 }}>{station}</span>
              <span className="badge badge-blue" style={{ marginLeft: 4 }}>{stationQueue.length} driver{stationQueue.length !== 1 ? "s" : ""}</span>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pos</th>
                  <th>Driver</th>
                  <th>Vehicle</th>
                  <th>Status</th>
                  <th>Since</th>
                </tr>
              </thead>
              <tbody>
                {stationQueue.map(q => {
                  const cfg = STATUS_CONFIG[q.status] || { label: q.status, badge: "badge-gray" };
                  return (
                    <tr key={q.id}>
                      <td>
                        <div style={{ width: 30, height: 30, background: "var(--primary)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700, fontSize: 13 }}>
                          {q.position}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div className="avatar">{initials(q.driverName)}</div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{q.driverName}</div>
                            <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{q.driverPhone}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, textTransform: "capitalize" }}>{q.vehicleType}</div>
                        <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{q.vehicleNumber}</div>
                      </td>
                      <td><span className={`badge ${cfg.badge}`}>{cfg.label}</span></td>
                      <td style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
                        {q.joinedAt ? new Date(q.joinedAt).toLocaleTimeString() : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

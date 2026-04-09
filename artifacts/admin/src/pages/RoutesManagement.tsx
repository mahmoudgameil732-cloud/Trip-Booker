import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Route {
  id: number;
  name: string;
  fromCity: string;
  toCity: string;
  price: number;
  durationMinutes: number;
}

export default function RoutesManagement() {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getRoutes().then(setRoutes).catch(console.error).finally(() => setLoading(false));
  }, []);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m > 0 ? m + "m" : ""}`.trim() : `${m}m`;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Route Management</div>
          <div className="page-subtitle">{routes.length} active routes</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16, marginBottom: 24 }}>
        {loading ? (
          <div style={{ padding: 40, color: "var(--muted-foreground)" }}>Loading routes...</div>
        ) : routes.map(route => (
          <div key={route.id} className="card" style={{ padding: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, background: "#dbeafe", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span className="material-symbols-outlined" style={{ color: "#1d4ed8", fontSize: 20 }}>alt_route</span>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{route.name}</div>
                <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>Route #{route.id}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
              <span className="badge badge-blue">{route.fromCity}</span>
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--muted-foreground)" }}>arrow_forward</span>
              <span className="badge badge-blue">{route.toCity}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={{ background: "var(--muted)", borderRadius: 8, padding: "10px 12px" }}>
                <div style={{ fontSize: 11, color: "var(--muted-foreground)", fontWeight: 600, marginBottom: 2 }}>PRICE</div>
                <div style={{ fontWeight: 800, fontSize: 18, color: "var(--primary)" }}>EGP {route.price}</div>
              </div>
              <div style={{ background: "var(--muted)", borderRadius: 8, padding: "10px 12px" }}>
                <div style={{ fontSize: 11, color: "var(--muted-foreground)", fontWeight: 600, marginBottom: 2 }}>DURATION</div>
                <div style={{ fontWeight: 800, fontSize: 18 }}>{formatDuration(route.durationMinutes)}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 15 }}>All Routes</div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Route Name</th>
              <th>From</th>
              <th>To</th>
              <th>Price</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            {routes.map(r => (
              <tr key={r.id}>
                <td style={{ fontWeight: 600 }}>{r.name}</td>
                <td><span className="badge badge-blue">{r.fromCity}</span></td>
                <td><span className="badge badge-blue">{r.toCity}</span></td>
                <td style={{ fontWeight: 700 }}>EGP {r.price}</td>
                <td style={{ color: "var(--muted-foreground)" }}>{formatDuration(r.durationMinutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

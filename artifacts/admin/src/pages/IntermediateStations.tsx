import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const INTERMEDIATE: Record<string, string[]> = {
  "Cairo to Tanta": ["Kafr el-Zayyat", "Banha", "Kafr Shukr"],
  "Cairo to Alexandria": ["Tanta", "Damanhur", "Abu Hummus"],
  "Cairo to Port Said": ["Ismailia", "Qantara"],
  "Cairo to Mansoura": ["Benha", "Mit Ghamr", "Zifta"],
  "Cairo to Luxor": ["Minya", "Asyut", "Sohag", "Qena"],
  "Cairo to Aswan": ["Minya", "Asyut", "Sohag", "Qena", "Luxor"],
};

export default function IntermediateStations() {
  const [routes, setRoutes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getRoutes().then(setRoutes).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Intermediate Stations</div>
          <div className="page-subtitle">Stops along each route</div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: 40, color: "var(--muted-foreground)" }}>Loading routes...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
          {routes.map(route => {
            const key = `${route.fromCity} to ${route.toCity}`;
            const stops = INTERMEDIATE[key] || [];
            return (
              <div key={route.id} className="card" style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
                  <div style={{ width: 40, height: 40, background: "#dbeafe", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span className="material-symbols-outlined" style={{ color: "#1d4ed8", fontSize: 20 }}>commit</span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{route.name}</div>
                    <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{stops.length} intermediate stop{stops.length !== 1 ? "s" : ""}</div>
                  </div>
                </div>

                <div style={{ position: "relative", paddingLeft: 20 }}>
                  {/* Start */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <div style={{ position: "absolute", left: 0, width: 12, height: 12, background: "var(--primary)", borderRadius: "50%", border: "2px solid var(--primary)" }} />
                    <div style={{ marginLeft: 4, fontWeight: 700, color: "var(--primary)" }}>{route.fromCity}</div>
                  </div>

                  {/* Line */}
                  {stops.map((stop, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, position: "relative" }}>
                      <div style={{ position: "absolute", left: 4, width: 4, height: 4, background: "var(--border)", borderRadius: "50%", border: "2px solid #94a3b8" }} />
                      <div style={{ position: "absolute", left: 5, top: -10, width: 2, height: 10, background: "var(--border)" }} />
                      <div style={{ marginLeft: 4, fontSize: 13, color: "var(--muted-foreground)" }}>{stop}</div>
                    </div>
                  ))}

                  {stops.length === 0 && (
                    <div style={{ marginBottom: 12, fontSize: 13, color: "var(--muted-foreground)" }}>Direct route (no intermediate stops)</div>
                  )}

                  {/* End */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, position: "relative" }}>
                    <div style={{ position: "absolute", left: 0, width: 12, height: 12, background: "#22c55e", borderRadius: "50%", border: "2px solid #22c55e" }} />
                    <div style={{ marginLeft: 4, fontWeight: 700, color: "#15803d" }}>{route.toCity}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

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

export default function PricingMatrix() {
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

  const pricePerMin = (r: Route) => r.durationMinutes > 0 ? (r.price / r.durationMinutes).toFixed(2) : "—";

  const tiers = [
    { label: "Economy", multiplier: 1.0, description: "Standard fare", color: "#dcfce7", textColor: "#15803d" },
    { label: "Comfort", multiplier: 1.3, description: "+30% premium", color: "#dbeafe", textColor: "#1d4ed8" },
    { label: "Express", multiplier: 1.6, description: "+60% premium", color: "#ede9fe", textColor: "#7c3aed" },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Pricing Matrix</div>
          <div className="page-subtitle">Route pricing tiers and fare configuration</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
        {tiers.map(tier => (
          <div key={tier.label} className="card" style={{ padding: 20, border: `2px solid ${tier.color}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, background: tier.color, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span className="material-symbols-outlined" style={{ color: tier.textColor, fontSize: 20 }}>price_change</span>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{tier.label}</div>
                <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{tier.description}</div>
              </div>
            </div>
            <div style={{ fontWeight: 800, fontSize: 28, color: tier.textColor }}>{tier.multiplier}×</div>
            <div style={{ fontSize: 12, color: "var(--muted-foreground)", marginTop: 4 }}>base fare multiplier</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 15 }}>Route Pricing Table</div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading routes...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Route</th>
                <th>From → To</th>
                <th>Duration</th>
                <th>Economy</th>
                <th>Comfort</th>
                <th>Express</th>
                <th>EGP/min</th>
              </tr>
            </thead>
            <tbody>
              {routes.map(r => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td>
                    <span className="badge badge-blue">{r.fromCity}</span>
                    <span className="material-symbols-outlined" style={{ fontSize: 14, margin: "0 4px", color: "var(--muted-foreground)" }}>arrow_forward</span>
                    <span className="badge badge-blue">{r.toCity}</span>
                  </td>
                  <td style={{ color: "var(--muted-foreground)" }}>{formatDuration(r.durationMinutes)}</td>
                  <td style={{ fontWeight: 700, color: "#15803d" }}>EGP {r.price}</td>
                  <td style={{ fontWeight: 700, color: "#1d4ed8" }}>EGP {Math.round(r.price * 1.3)}</td>
                  <td style={{ fontWeight: 700, color: "#7c3aed" }}>EGP {Math.round(r.price * 1.6)}</td>
                  <td style={{ color: "var(--muted-foreground)", fontSize: 13 }}>{pricePerMin(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

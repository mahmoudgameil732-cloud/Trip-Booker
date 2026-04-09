import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function PaymentMonitoring() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getBookings().then(setBookings).catch(console.error).finally(() => setLoading(false));
  }, []);

  const confirmed = bookings.filter(b => b.status === "confirmed");
  const totalRevenue = confirmed.reduce((s: number, b: any) => s + b.totalPrice, 0);
  const avgTicket = confirmed.length > 0 ? Math.round(totalRevenue / confirmed.length) : 0;

  const byRoute: Record<string, { count: number; revenue: number }> = {};
  confirmed.forEach((b: any) => {
    const key = b.routeName || "Unknown";
    if (!byRoute[key]) byRoute[key] = { count: 0, revenue: 0 };
    byRoute[key].count++;
    byRoute[key].revenue += b.totalPrice;
  });

  const routeList = Object.entries(byRoute)
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 8);

  const initials = (name: string) => name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "??";

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Payment Monitoring</div>
          <div className="page-subtitle">Revenue tracking and financial overview</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Total Revenue", value: `EGP ${totalRevenue.toLocaleString()}`, icon: "payments", color: "#dcfce7", iconColor: "#15803d" },
          { label: "Paid Bookings", value: confirmed.length, icon: "receipt_long", color: "#dbeafe", iconColor: "#1d4ed8" },
          { label: "Avg Ticket", value: `EGP ${avgTicket}`, icon: "local_atm", color: "#ede9fe", iconColor: "#7c3aed" },
          { label: "Cancelled", value: bookings.filter((b: any) => b.status === "cancelled").length, icon: "cancel", color: "#fee2e2", iconColor: "#dc2626" },
        ].map(card => (
          <div key={card.label} className="stat-card">
            <div className="icon-wrap" style={{ background: card.color }}>
              <span className="material-symbols-outlined" style={{ color: card.iconColor, fontSize: 22 }}>{card.icon}</span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{card.value}</div>
            <div style={{ fontSize: 13, color: "var(--muted-foreground)", fontWeight: 600 }}>{card.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card">
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 15 }}>Revenue by Route</div>
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            {loading ? (
              <div style={{ color: "var(--muted-foreground)", fontSize: 13 }}>Loading...</div>
            ) : routeList.map(([route, data]) => (
              <div key={route}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{route}</span>
                  <span style={{ fontSize: 13, color: "var(--primary)", fontWeight: 700 }}>EGP {data.revenue.toLocaleString()}</span>
                </div>
                <div style={{ height: 6, background: "var(--border)", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ height: "100%", background: "var(--primary)", borderRadius: 3, width: `${Math.round((data.revenue / totalRevenue) * 100)}%` }} />
                </div>
                <div style={{ fontSize: 11, color: "var(--muted-foreground)", marginTop: 2 }}>{data.count} booking{data.count !== 1 ? "s" : ""}</div>
              </div>
            ))}
            {routeList.length === 0 && <div style={{ color: "var(--muted-foreground)", fontSize: 13 }}>No revenue data yet</div>}
          </div>
        </div>

        <div className="card">
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 15 }}>Recent Payments</div>
          <div style={{ maxHeight: 360, overflowY: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rider</th>
                  <th>Route</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={3} style={{ textAlign: "center", padding: 24, color: "var(--muted-foreground)" }}>Loading...</td></tr>
                ) : confirmed.slice(0, 10).map((b: any) => (
                  <tr key={b.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="avatar" style={{ width: 28, height: 28, fontSize: 11 }}>{initials(b.riderName)}</div>
                        <span style={{ fontSize: 13, fontWeight: 600 }}>{b.riderName}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{b.fromCity} → {b.toCity}</td>
                    <td style={{ fontWeight: 700, color: "#15803d" }}>EGP {b.totalPrice}</td>
                  </tr>
                ))}
                {!loading && confirmed.length === 0 && (
                  <tr><td colSpan={3} style={{ textAlign: "center", padding: 24, color: "var(--muted-foreground)" }}>No payments yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

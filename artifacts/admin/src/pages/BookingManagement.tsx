import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Booking {
  id: number;
  seats: number;
  totalPrice: number;
  status: string;
  createdAt: string;
  riderName: string;
  riderPhone: string;
  routeName: string;
  fromCity: string;
  toCity: string;
  departureTime: string;
}

const STATUS_CONFIG: Record<string, { badge: string; label: string }> = {
  confirmed: { badge: "badge-success", label: "Confirmed" },
  pending: { badge: "badge-warning", label: "Pending" },
  cancelled: { badge: "badge-danger", label: "Cancelled" },
  completed: { badge: "badge-blue", label: "Completed" },
};

export default function BookingManagement() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.getBookings().then(setBookings).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = bookings.filter(b => {
    const matchFilter = filter === "all" || b.status === filter;
    const matchSearch = !search || b.riderName?.toLowerCase().includes(search.toLowerCase()) || b.riderPhone?.includes(search) || b.routeName?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const totalRevenue = bookings.filter(b => b.status === "confirmed").reduce((s, b) => s + b.totalPrice, 0);

  const initials = (name: string) => name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "??";

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Booking Management</div>
          <div className="page-subtitle">{bookings.length} total bookings</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { label: "Total", count: bookings.length, bg: "var(--muted)" },
          { label: "Confirmed", count: bookings.filter(b => b.status === "confirmed").length, bg: "#dcfce7" },
          { label: "Cancelled", count: bookings.filter(b => b.status === "cancelled").length, bg: "#fee2e2" },
          { label: "Revenue", count: `EGP ${totalRevenue.toLocaleString()}`, bg: "#dbeafe" },
        ].map(c => (
          <div key={c.label} style={{ background: c.bg, borderRadius: 10, padding: "14px 18px" }}>
            <div style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 600, marginBottom: 4 }}>{c.label}</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>{c.count}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {["all", "confirmed", "pending", "cancelled", "completed"].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "6px 12px", borderRadius: 8, border: "1.5px solid", fontSize: 12, fontWeight: 600, cursor: "pointer",
            background: filter === f ? "var(--primary)" : "transparent", color: filter === f ? "#fff" : "var(--primary)", borderColor: "var(--primary)" }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="search-bar">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
            <input placeholder="Search by rider name, phone, or route..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading bookings...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Rider</th>
                <th>Route</th>
                <th>Departure</th>
                <th>Seats</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => {
                const cfg = STATUS_CONFIG[b.status] || { badge: "badge-gray", label: b.status };
                return (
                  <tr key={b.id}>
                    <td style={{ color: "var(--muted-foreground)", fontSize: 12 }}>#{b.id}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="avatar" style={{ width: 30, height: 30, fontSize: 12 }}>{initials(b.riderName)}</div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{b.riderName}</div>
                          <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{b.riderPhone}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{b.routeName}</div>
                      <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{b.fromCity} → {b.toCity}</div>
                    </td>
                    <td style={{ fontSize: 13, fontWeight: 600 }}>{b.departureTime || "—"}</td>
                    <td style={{ fontWeight: 700 }}>{b.seats}</td>
                    <td style={{ fontWeight: 700, color: "var(--primary)" }}>EGP {b.totalPrice}</td>
                    <td><span className={`badge ${cfg.badge}`}>{cfg.label}</span></td>
                    <td style={{ fontSize: 12, color: "var(--muted-foreground)" }}>
                      {b.createdAt ? new Date(b.createdAt).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={8} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 32 }}>No bookings found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Trip {
  id: number;
  departureTime: string;
  status: string;
  totalSeats: number;
  createdAt: string;
  routeName: string;
  fromCity: string;
  toCity: string;
  price: number;
  driverName: string;
}

const STATUS_CONFIG: Record<string, { badge: string; label: string }> = {
  scheduled: { badge: "badge-blue", label: "Scheduled" },
  active: { badge: "badge-warning", label: "Active" },
  completed: { badge: "badge-success", label: "Completed" },
  cancelled: { badge: "badge-danger", label: "Cancelled" },
};

export default function TripManagement() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.getTrips().then(setTrips).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = trips.filter(t => {
    const matchFilter = filter === "all" || t.status === filter;
    const matchSearch = !search || t.routeName?.toLowerCase().includes(search.toLowerCase()) || t.fromCity?.toLowerCase().includes(search.toLowerCase()) || t.toCity?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Trip Management</div>
          <div className="page-subtitle">{trips.length} total trips</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {["all", "scheduled", "active", "completed", "cancelled"].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{ padding: "6px 12px", borderRadius: 8, border: "1.5px solid", fontSize: 12, fontWeight: 600, cursor: "pointer",
                background: filter === f ? "var(--primary)" : "transparent",
                color: filter === f ? "#fff" : "var(--primary)",
                borderColor: "var(--primary)" }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="search-bar">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
            <input placeholder="Search by route or city..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading trips...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Route</th>
                <th>Departure</th>
                <th>Driver</th>
                <th>Seats</th>
                <th>Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(t => {
                const cfg = STATUS_CONFIG[t.status] || { badge: "badge-gray", label: t.status };
                return (
                  <tr key={t.id}>
                    <td style={{ color: "var(--muted-foreground)", fontSize: 13 }}>#{t.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{t.routeName || "—"}</div>
                      <div style={{ fontSize: 12, color: "var(--muted-foreground)", display: "flex", alignItems: "center", gap: 4 }}>
                        {t.fromCity} <span className="material-symbols-outlined" style={{ fontSize: 12 }}>arrow_forward</span> {t.toCity}
                      </div>
                    </td>
                    <td style={{ fontSize: 13, fontWeight: 600 }}>{t.departureTime}</td>
                    <td style={{ fontSize: 13 }}>{t.driverName || <span style={{ color: "var(--muted-foreground)" }}>Unassigned</span>}</td>
                    <td style={{ fontWeight: 600 }}>{t.totalSeats}</td>
                    <td style={{ fontWeight: 700 }}>EGP {t.price}</td>
                    <td><span className={`badge ${cfg.badge}`}>{cfg.label}</span></td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 32 }}>No trips found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

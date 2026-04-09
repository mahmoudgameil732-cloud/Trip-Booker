import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Rider {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  createdAt: string;
  totalBookings: number;
}

export default function RidersManagement() {
  const [riders, setRiders] = useState<Rider[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.getRiders().then(setRiders).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = riders.filter(r =>
    !search || r.name?.toLowerCase().includes(search.toLowerCase()) || r.phone?.includes(search)
  );

  const initials = (name: string) => name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "??";

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Rider Management</div>
          <div className="page-subtitle">{riders.length} registered riders</div>
        </div>
      </div>

      <div className="card">
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
          <div className="search-bar">
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>search</span>
            <input placeholder="Search by name or phone..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading riders...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Rider</th>
                <th>Contact</th>
                <th>Total Bookings</th>
                <th>Member Since</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div className="avatar">{initials(r.name)}</div>
                      <div style={{ fontWeight: 600 }}>{r.name}</div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>{r.phone}</div>
                    {r.email && <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{r.email}</div>}
                  </td>
                  <td>
                    <span className="badge badge-blue">{r.totalBookings} booking{r.totalBookings !== 1 ? "s" : ""}</span>
                  </td>
                  <td style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={4} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 32 }}>No riders found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

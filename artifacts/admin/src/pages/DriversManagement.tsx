import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Driver {
  id: number;
  name: string;
  phone: string;
  email: string;
  vehicleType: string;
  vehicleNumber: string;
  station: string;
  shift: string;
  approved: boolean;
  rating: string;
  totalTrips: number;
  createdAt: string;
}

export default function DriversManagement() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "approved" | "pending">("all");

  useEffect(() => {
    api.getDrivers().then(setDrivers).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = drivers.filter(d => {
    const matchFilter = filter === "all" || (filter === "approved" ? d.approved : !d.approved);
    const matchSearch = !search || d.name?.toLowerCase().includes(search.toLowerCase()) || d.phone?.includes(search) || d.vehicleNumber?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const initials = (name: string) => name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "??";
  const vehicleLabel = (v: string) => ({ microbus: "Microbus", car: "Car" }[v] || v);
  const shiftLabel = (s: string) => ({ morning: "Morning", afternoon: "Afternoon", night: "Night" }[s] || s);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Driver Management</div>
          <div className="page-subtitle">{drivers.length} total drivers</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {(["all", "approved", "pending"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{ padding: "6px 14px", borderRadius: 8, border: "1.5px solid", fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.15s",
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
            <input placeholder="Search by name, phone, or vehicle number..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading drivers...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Station</th>
                <th>Shift</th>
                <th>Trips</th>
                <th>Rating</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(d => (
                <tr key={d.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div className="avatar" style={{ background: d.approved ? "#dcfce7" : "#fef9c3", color: d.approved ? "#15803d" : "#a16207" }}>
                        {initials(d.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{d.name}</div>
                        <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{d.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{vehicleLabel(d.vehicleType)}</div>
                    <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{d.vehicleNumber}</div>
                  </td>
                  <td style={{ fontSize: 13 }}>{d.station}</td>
                  <td><span className="badge badge-blue">{shiftLabel(d.shift)}</span></td>
                  <td style={{ fontWeight: 700 }}>{d.totalTrips}</td>
                  <td>
                    {d.rating && parseFloat(d.rating) > 0 ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span className="material-symbols-outlined" style={{ fontSize: 16, color: "#f59e0b" }}>star</span>
                        <span style={{ fontWeight: 600 }}>{d.rating}</span>
                      </div>
                    ) : <span style={{ color: "var(--muted-foreground)", fontSize: 13 }}>No rating</span>}
                  </td>
                  <td>
                    <span className={`badge ${d.approved ? "badge-success" : "badge-warning"}`}>
                      {d.approved ? "Approved" : "Pending"}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 32 }}>No drivers found</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

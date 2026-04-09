import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function UserProfiles() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [riders, setRiders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"drivers" | "riders">("drivers");
  const [selected, setSelected] = useState<any | null>(null);

  useEffect(() => {
    Promise.all([api.getDrivers(), api.getRiders()])
      .then(([d, r]) => { setDrivers(d); setRiders(r); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const users = tab === "drivers" ? drivers : riders;
  const initials = (name: string) => name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "??";

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">User Profiles</div>
          <div className="page-subtitle">View detailed user information</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {(["drivers", "riders"] as const).map(t => (
            <button key={t} onClick={() => { setTab(t); setSelected(null); }}
              style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid", fontSize: 13, fontWeight: 600, cursor: "pointer",
                background: tab === t ? "var(--primary)" : "transparent", color: tab === t ? "#fff" : "var(--primary)", borderColor: "var(--primary)" }}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 320px" : "1fr", gap: 20 }}>
        <div className="card">
          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "var(--muted-foreground)" }}>Loading...</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  {tab === "drivers" && <th>Vehicle</th>}
                  {tab === "drivers" && <th>Status</th>}
                  {tab === "riders" && <th>Bookings</th>}
                  <th>Joined</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} style={{ cursor: "pointer", background: selected?.id === u.id ? "#f0f7ff" : undefined }} onClick={() => setSelected(u)}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="avatar" style={{ background: tab === "drivers" ? (u.approved ? "#dcfce7" : "#fef9c3") : "#dbeafe", color: tab === "drivers" ? (u.approved ? "#15803d" : "#a16207") : "#1d4ed8" }}>
                          {initials(u.name)}
                        </div>
                        <div style={{ fontWeight: 600 }}>{u.name}</div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>{u.phone}</td>
                    {tab === "drivers" && <td style={{ fontSize: 13 }}>{u.vehicleType} · {u.vehicleNumber}</td>}
                    {tab === "drivers" && <td><span className={`badge ${u.approved ? "badge-success" : "badge-warning"}`}>{u.approved ? "Active" : "Pending"}</span></td>}
                    {tab === "riders" && <td><span className="badge badge-blue">{u.totalBookings}</span></td>}
                    <td style={{ fontSize: 12, color: "var(--muted-foreground)" }}>
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td>
                      <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--muted-foreground)" }}>chevron_right</span>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 32 }}>No {tab} found</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {selected && (
          <div className="card" style={{ padding: 24, alignSelf: "start" }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button onClick={() => setSelected(null)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "var(--muted-foreground)" }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div className="avatar" style={{ width: 64, height: 64, fontSize: 22, margin: "0 auto 12px", background: "#dbeafe", color: "#1d4ed8" }}>
                {initials(selected.name)}
              </div>
              <div style={{ fontWeight: 700, fontSize: 18 }}>{selected.name}</div>
              <div style={{ fontSize: 13, color: "var(--muted-foreground)" }}>{tab === "drivers" ? "Driver" : "Rider"}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { label: "Phone", value: selected.phone, icon: "phone" },
                { label: "Email", value: selected.email || "Not provided", icon: "email" },
                ...(tab === "drivers" ? [
                  { label: "Vehicle", value: `${selected.vehicleType} · ${selected.vehicleNumber}`, icon: "directions_car" },
                  { label: "Station", value: selected.station, icon: "location_on" },
                  { label: "Shift", value: selected.shift, icon: "schedule" },
                  { label: "Trips", value: selected.totalTrips, icon: "trip_origin" },
                  { label: "Rating", value: selected.rating || "Not rated", icon: "star" },
                ] : [
                  { label: "Bookings", value: selected.totalBookings, icon: "book_online" },
                ]),
              ].map(item => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: "var(--muted)", borderRadius: 8 }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--primary)" }}>{item.icon}</span>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--muted-foreground)", fontWeight: 600 }}>{item.label}</div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{item.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function ShiftManagement() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDrivers().then(d => { setDrivers(d); setLoading(false); }).catch(console.error);
  }, []);

  const shiftGroups = {
    morning: drivers.filter(d => d.shift === "morning"),
    afternoon: drivers.filter(d => d.shift === "afternoon"),
    night: drivers.filter(d => d.shift === "night"),
  };

  const shiftConfig = {
    morning: { label: "Morning Shift", time: "06:00 – 14:00", icon: "wb_sunny", color: "#fef9c3", iconColor: "#a16207" },
    afternoon: { label: "Afternoon Shift", time: "14:00 – 22:00", icon: "wb_twilight", color: "#fee2e2", iconColor: "#dc2626" },
    night: { label: "Night Shift", time: "22:00 – 06:00", icon: "bedtime", color: "#ede9fe", iconColor: "#7c3aed" },
  };

  const initials = (name: string) => name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "??";

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Shift Management</div>
          <div className="page-subtitle">Driver shift assignments and scheduling</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }}>
        {(Object.entries(shiftGroups) as [keyof typeof shiftGroups, any[]][]).map(([key, group]) => {
          const config = shiftConfig[key];
          return (
            <div key={key} className="card">
              <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 38, height: 38, background: config.color, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <span className="material-symbols-outlined" style={{ color: config.iconColor, fontSize: 20 }}>{config.icon}</span>
                  </div>
                  <div>
                    <div style={{ fontWeight: 700 }}>{config.label}</div>
                    <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{config.time}</div>
                  </div>
                  <div style={{ marginLeft: "auto", fontWeight: 800, fontSize: 22, color: "var(--primary)" }}>{group.length}</div>
                </div>
              </div>
              <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 8, maxHeight: 360, overflowY: "auto" }}>
                {loading ? (
                  <div style={{ color: "var(--muted-foreground)", fontSize: 13, padding: "8px 0" }}>Loading...</div>
                ) : group.length === 0 ? (
                  <div style={{ color: "var(--muted-foreground)", fontSize: 13, textAlign: "center", padding: "16px 0" }}>No drivers assigned</div>
                ) : group.map(d => (
                  <div key={d.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", background: "var(--muted)", borderRadius: 8 }}>
                    <div className="avatar" style={{ width: 30, height: 30, fontSize: 12, background: config.color, color: config.iconColor }}>{initials(d.name)}</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{d.name}</div>
                      <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{d.station}</div>
                    </div>
                    <span className={`badge ${d.approved ? "badge-success" : "badge-warning"}`} style={{ marginLeft: "auto", fontSize: 11 }}>
                      {d.approved ? "Active" : "Pending"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

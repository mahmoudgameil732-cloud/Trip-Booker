const ACTIVITIES = [
  { id: 1, action: "Driver approved", detail: "Ahmed Hassan (#12) was approved", time: "2 min ago", icon: "how_to_reg", color: "#dcfce7", iconColor: "#15803d" },
  { id: 2, action: "New booking", detail: "Rider booked Cairo → Alexandria (2 seats)", time: "5 min ago", icon: "book_online", color: "#dbeafe", iconColor: "#1d4ed8" },
  { id: 3, action: "Trip started", detail: "Route Cairo → Tanta Trip #45 is now active", time: "12 min ago", icon: "trip_origin", color: "#fef9c3", iconColor: "#a16207" },
  { id: 4, action: "Driver registered", detail: "New driver Mohamed Ali registered", time: "20 min ago", icon: "person_add", color: "#ede9fe", iconColor: "#7c3aed" },
  { id: 5, action: "Booking cancelled", detail: "Booking #88 cancelled by rider", time: "35 min ago", icon: "cancel", color: "#fee2e2", iconColor: "#dc2626" },
  { id: 6, action: "Shift started", detail: "Driver started shift at Ramses Station", time: "45 min ago", icon: "directions_bus", color: "#dbeafe", iconColor: "#1d4ed8" },
  { id: 7, action: "Trip completed", detail: "Route Cairo → Tanta Trip #42 completed", time: "1 hour ago", icon: "check_circle", color: "#dcfce7", iconColor: "#15803d" },
  { id: 8, action: "Rider registered", detail: "New rider Sarah Ahmed signed up", time: "2 hours ago", icon: "person_add", color: "#ede9fe", iconColor: "#7c3aed" },
  { id: 9, action: "New booking", detail: "Rider booked Tanta → Cairo (1 seat)", time: "2.5 hours ago", icon: "book_online", color: "#dbeafe", iconColor: "#1d4ed8" },
  { id: 10, action: "Trip scheduled", detail: "New trip scheduled for Route Cairo → Port Said", time: "3 hours ago", icon: "schedule", color: "#fef9c3", iconColor: "#a16207" },
  { id: 11, action: "Driver approval revoked", detail: "Driver #7 suspended pending review", time: "4 hours ago", icon: "block", color: "#fee2e2", iconColor: "#dc2626" },
  { id: 12, action: "Payment received", detail: "EGP 125 received for Booking #84", time: "5 hours ago", icon: "payments", color: "#dcfce7", iconColor: "#15803d" },
];

export default function ActivityLog() {
  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Activity Log</div>
          <div className="page-subtitle">Recent platform events and actions</div>
        </div>
        <button className="btn-outline" style={{ padding: "6px 12px", fontSize: 13 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>download</span>
          Export
        </button>
      </div>

      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
          <span className="material-symbols-outlined" style={{ color: "var(--primary)", fontSize: 20 }}>timeline</span>
          <span style={{ fontWeight: 700, fontSize: 15 }}>All Activity</span>
          <span className="badge badge-blue" style={{ marginLeft: 4 }}>{ACTIVITIES.length} events</span>
        </div>
        <div style={{ padding: "16px 20px" }}>
          {ACTIVITIES.map((activity, index) => (
            <div key={activity.id} style={{ display: "flex", gap: 16, paddingBottom: 20, position: "relative" }}>
              {index < ACTIVITIES.length - 1 && (
                <div style={{ position: "absolute", left: 19, top: 38, width: 2, height: "calc(100% - 20px)", background: "var(--border)" }} />
              )}
              <div style={{ width: 40, height: 40, background: activity.color, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, zIndex: 1 }}>
                <span className="material-symbols-outlined" style={{ color: activity.iconColor, fontSize: 20 }}>{activity.icon}</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{activity.action}</span>
                  <span style={{ fontSize: 12, color: "var(--muted-foreground)", marginLeft: "auto" }}>{activity.time}</span>
                </div>
                <div style={{ fontSize: 13, color: "var(--muted-foreground)" }}>{activity.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

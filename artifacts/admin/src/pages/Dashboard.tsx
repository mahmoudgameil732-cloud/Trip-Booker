import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Link } from "wouter";

interface Stats {
  totalUsers: number;
  totalRiders: number;
  totalDrivers: number;
  totalTrips: number;
  totalBookings: number;
  confirmedBookings: number;
  totalRoutes: number;
  pendingDrivers: number;
  approvedDrivers: number;
  activeTrips: number;
  totalRevenue: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStats().then(setStats).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300 }}>
      <div style={{ color: "var(--muted-foreground)" }}>Loading dashboard...</div>
    </div>
  );

  const statCards = [
    { label: "Total Riders", value: stats?.totalRiders ?? 0, icon: "people", color: "#dbeafe", iconColor: "#1d4ed8", link: "/riders" },
    { label: "Total Drivers", value: stats?.totalDrivers ?? 0, icon: "directions_car", color: "#dcfce7", iconColor: "#15803d", link: "/drivers" },
    { label: "Pending Approvals", value: stats?.pendingDrivers ?? 0, icon: "how_to_reg", color: "#fef9c3", iconColor: "#a16207", link: "/drivers/approval" },
    { label: "Active Trips", value: stats?.activeTrips ?? 0, icon: "calendar_month", color: "#ede9fe", iconColor: "#7c3aed", link: "/schedule" },
    { label: "Total Trips", value: stats?.totalTrips ?? 0, icon: "trip_origin", color: "#fce7f3", iconColor: "#be185d", link: "/trips" },
    { label: "Total Bookings", value: stats?.totalBookings ?? 0, icon: "book_online", color: "#ccfbf1", iconColor: "#0f766e", link: "/bookings" },
    { label: "Routes", value: stats?.totalRoutes ?? 0, icon: "alt_route", color: "#fee2e2", iconColor: "#dc2626", link: "/routes" },
    { label: "Total Revenue", value: `EGP ${(stats?.totalRevenue ?? 0).toLocaleString()}`, icon: "payments", color: "#f0fdf4", iconColor: "#16a34a", link: "/payments" },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Welcome back, here's what's happening on Muasla</div>
        </div>
        <div style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
          Last updated just now
        </div>
      </div>

      {/* Alert: Pending Drivers */}
      {(stats?.pendingDrivers ?? 0) > 0 && (
        <Link href="/drivers/approval">
          <a style={{ textDecoration: "none" }}>
            <div style={{ background: "#fef9c3", border: "1px solid #fde047", borderRadius: 10, padding: "14px 20px", marginBottom: 24, display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }}>
              <span className="material-symbols-outlined" style={{ color: "#a16207", fontSize: 22 }}>warning</span>
              <div>
                <div style={{ fontWeight: 700, color: "#854d0e", fontSize: 14 }}>{stats?.pendingDrivers} driver{stats?.pendingDrivers !== 1 ? "s" : ""} awaiting approval</div>
                <div style={{ color: "#92400e", fontSize: 13 }}>Click to review and approve pending driver accounts</div>
              </div>
              <span className="material-symbols-outlined" style={{ color: "#a16207", marginLeft: "auto" }}>chevron_right</span>
            </div>
          </a>
        </Link>
      )}

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16, marginBottom: 32 }}>
        {statCards.map(card => (
          <Link key={card.label} href={card.link}>
            <a style={{ textDecoration: "none" }}>
              <div className="stat-card" style={{ cursor: "pointer", transition: "box-shadow 0.15s" }}
                onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)")}
                onMouseLeave={e => (e.currentTarget.style.boxShadow = "none")}
              >
                <div className="icon-wrap" style={{ background: card.color }}>
                  <span className="material-symbols-outlined" style={{ color: card.iconColor, fontSize: 22 }}>{card.icon}</span>
                </div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "var(--foreground)" }}>{card.value}</div>
                <div style={{ fontSize: 13, color: "var(--muted-foreground)", fontWeight: 600 }}>{card.label}</div>
              </div>
            </a>
          </Link>
        ))}
      </div>

      {/* Quick links */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div className="card">
          <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 15 }}>Quick Actions</div>
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { label: "Review Driver Approvals", icon: "how_to_reg", href: "/drivers/approval", color: "#fef9c3" },
              { label: "Monitor Live Trips", icon: "my_location", href: "/live", color: "#dbeafe" },
              { label: "View Trip Schedule", icon: "calendar_month", href: "/schedule", color: "#ede9fe" },
              { label: "Manage Bookings", icon: "book_online", href: "/bookings", color: "#ccfbf1" },
            ].map(action => (
              <Link key={action.href} href={action.href}>
                <a style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: action.color, borderRadius: 8, cursor: "pointer" }}>
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{action.icon}</span>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{action.label}</span>
                  <span className="material-symbols-outlined" style={{ marginLeft: "auto", fontSize: 18, color: "var(--muted-foreground)" }}>chevron_right</span>
                </a>
              </Link>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--border)", fontWeight: 700, fontSize: 15 }}>Platform Summary</div>
          <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "Approved Drivers", value: stats?.approvedDrivers ?? 0, total: stats?.totalDrivers ?? 0 },
              { label: "Confirmed Bookings", value: stats?.confirmedBookings ?? 0, total: stats?.totalBookings ?? 0 },
            ].map(item => (
              <div key={item.label}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{item.label}</span>
                  <span style={{ fontSize: 13, color: "var(--muted-foreground)" }}>{item.value} / {item.total}</span>
                </div>
                <div style={{ height: 6, background: "var(--border)", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    background: "var(--primary)",
                    borderRadius: 3,
                    width: `${item.total > 0 ? Math.round((item.value / item.total) * 100) : 0}%`,
                    transition: "width 0.5s ease",
                  }} />
                </div>
              </div>
            ))}
            <div style={{ marginTop: 8, padding: "14px 16px", background: "var(--muted)", borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 600, marginBottom: 4 }}>Total Platform Revenue</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "var(--primary)" }}>EGP {(stats?.totalRevenue ?? 0).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAdminAuth } from "@/context/AdminAuthContext";

const navGroups = [
  {
    label: "Overview",
    items: [
      { icon: "dashboard", label: "Dashboard", path: "/dashboard" },
      { icon: "timeline", label: "Activity Log", path: "/activity" },
    ],
  },
  {
    label: "People",
    items: [
      { icon: "how_to_reg", label: "Driver Approval", path: "/drivers/approval" },
      { icon: "directions_car", label: "Driver Management", path: "/drivers" },
      { icon: "people", label: "Rider Management", path: "/riders" },
      { icon: "person_search", label: "User Profiles", path: "/profiles" },
    ],
  },
  {
    label: "Operations",
    items: [
      { icon: "alt_route", label: "Route Management", path: "/routes" },
      { icon: "location_on", label: "Station Management", path: "/stations" },
      { icon: "map", label: "Area Management", path: "/areas" },
      { icon: "schedule", label: "Shift Management", path: "/shifts" },
      { icon: "table_chart", label: "Shift Templates", path: "/shift-templates" },
      { icon: "assignment", label: "Shift Requests", path: "/shift-requests" },
      { icon: "directions_bus", label: "Driver Shifts", path: "/driver-shifts" },
      { icon: "calendar_month", label: "Trip Schedule", path: "/schedule" },
      { icon: "trip_origin", label: "Trip Management", path: "/trips" },
      { icon: "my_location", label: "Live Monitoring", path: "/live" },
      { icon: "commit", label: "Intermediate Stations", path: "/intermediate" },
    ],
  },
  {
    label: "Finance",
    items: [
      { icon: "book_online", label: "Booking Management", path: "/bookings" },
      { icon: "payments", label: "Payment Monitoring", path: "/payments" },
      { icon: "price_change", label: "Pricing Matrix", path: "/pricing" },
    ],
  },
  {
    label: "Config",
    items: [
      { icon: "settings", label: "Settings", path: "/settings" },
    ],
  },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { admin, logout } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const currentPageLabel = navGroups
    .flatMap(g => g.items)
    .find(item => location === item.path || location.startsWith(item.path + "/"))
    ?.label ?? "Admin";

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 240 : 64,
        flexShrink: 0,
        background: "var(--sidebar)",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.2s ease",
        overflow: "hidden",
      }}>
        {/* Logo */}
        <div style={{ padding: "20px 16px", display: "flex", alignItems: "center", gap: 12, borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ width: 36, height: 36, background: "rgba(255,255,255,0.15)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <span className="material-symbols-outlined" style={{ color: "#fff", fontSize: 20 }}>directions_bus</span>
          </div>
          {sidebarOpen && (
            <div>
              <div style={{ color: "#fff", fontWeight: 800, fontSize: 16 }}>مواصلة</div>
              <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 11 }}>Admin Panel</div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ marginLeft: "auto", background: "transparent", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.6)", display: "flex", flexShrink: 0 }}
          >
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
              {sidebarOpen ? "chevron_left" : "chevron_right"}
            </span>
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: "auto", padding: "12px 8px" }}>
          {navGroups.map(group => (
            <div key={group.label} style={{ marginBottom: 4 }}>
              {sidebarOpen && (
                <div style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.08em", padding: "8px 8px 4px" }}>
                  {group.label}
                </div>
              )}
              {group.items.map(item => {
                const isActive = location === item.path || (item.path !== "/dashboard" && location.startsWith(item.path));
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`sidebar-link${isActive ? " active" : ""}`}
                    title={!sidebarOpen ? item.label : undefined}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 20, flexShrink: 0 }}>{item.icon}</span>
                    {sidebarOpen && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: "12px 8px", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
          <div className="sidebar-link" style={{ justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>admin_panel_settings</span>
              </div>
              {sidebarOpen && (
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{admin?.name}</div>
                  <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>Super Admin</div>
                </div>
              )}
            </div>
            {sidebarOpen && (
              <button onClick={logout} style={{ background: "transparent", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.5)" }} title="Logout">
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>logout</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Topbar */}
        <header style={{ height: 60, background: "#fff", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", padding: "0 24px", gap: 16, flexShrink: 0 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{currentPageLabel}</div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
              {new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: "auto", padding: 24 }}>
          {children}
        </main>
      </div>
    </div>
  );
}

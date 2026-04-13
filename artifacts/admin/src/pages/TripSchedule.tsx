import { useEffect, useState } from "react";
import { Link } from "wouter";
import { api } from "@/lib/api";

interface Trip {
  id: number;
  departureDate: string | null;
  departureTime: string;
  arrivalTime: string | null;
  shiftPeriod: string | null;
  vehicleLabel: string | null;
  direction: string | null;
  status: string;
  totalSeats: number;
  bookedSeats: number;
  availableSeats: number;
  routeId: number;
  driverId: number | null;
  routeName: string;
  fromCity: string;
  toCity: string;
  price: number;
  driverName: string | null;
  driverPhone: string | null;
}

const STATUS_CONFIG: Record<string, { badge: string; label: string }> = {
  scheduled:   { badge: "badge-blue",    label: "Scheduled" },
  confirmed:   { badge: "badge-green",   label: "Confirmed" },
  in_progress: { badge: "badge-warning", label: "In Progress" },
  active:      { badge: "badge-warning", label: "Active" },
  arrived:     { badge: "badge-purple",  label: "Arrived" },
  completed:   { badge: "badge-success", label: "Completed" },
  cancelled:   { badge: "badge-danger",  label: "Cancelled" },
};

function fmt(t: string | null | undefined) {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

function toISO(d: Date) {
  return d.toISOString().split("T")[0];
}

function addDays(d: Date, n: number) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function startOfWeek(d: Date) {
  const r = new Date(d);
  const day = r.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  r.setDate(r.getDate() + diff);
  return r;
}

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FULL_DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function TripSchedule() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [viewMode, setViewMode] = useState<"week" | "all">("week");

  const load = () => {
    setLoading(true);
    api.getTrips()
      .then(data => setTrips(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const today = toISO(new Date());
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const prevWeek = () => setWeekStart(d => addDays(d, -7));
  const nextWeek = () => setWeekStart(d => addDays(d, 7));
  const goToday = () => setWeekStart(startOfWeek(new Date()));

  const tripsForDate = (dateISO: string) =>
    trips.filter(t => t.departureDate === dateISO)
      .sort((a, b) => a.departureTime.localeCompare(b.departureTime));

  const undatedTrips = trips.filter(t => !t.departureDate && t.status !== "completed" && t.status !== "cancelled");

  const scheduledCount = trips.filter(t => t.departureDate === today && t.status !== "cancelled").length;
  const activeCount = trips.filter(t => t.status === "active").length;
  const totalBookings = trips.reduce((s, t) => s + (t.bookedSeats ?? 0), 0);
  const undatedCount = undatedTrips.length;

  const weekLabel = (() => {
    const end = addDays(weekStart, 6);
    if (weekStart.getMonth() === end.getMonth()) {
      return `${MONTHS[weekStart.getMonth()]} ${weekStart.getDate()}–${end.getDate()}, ${weekStart.getFullYear()}`;
    }
    return `${MONTHS[weekStart.getMonth()]} ${weekStart.getDate()} – ${MONTHS[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
  })();

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Trip Schedule</div>
          <div className="page-subtitle">
            {scheduledCount} trips today · {activeCount} active · {totalBookings} total bookings
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn-secondary" onClick={load} style={{ gap: 6 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
            Refresh
          </button>
          <Link href="/trips" className="btn-primary" style={{ textDecoration: "none" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            Manage Trips
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Today's Trips", value: scheduledCount, icon: "today", color: "#dbeafe", iconColor: "#1d4ed8" },
          { label: "Active Now", value: activeCount, icon: "radio_button_checked", color: "#dcfce7", iconColor: "#15803d" },
          { label: "Total Bookings", value: totalBookings, icon: "book_online", color: "#fef9c3", iconColor: "#a16207" },
          { label: "Unscheduled", value: undatedCount, icon: "event_busy", color: "#fee2e2", iconColor: "#dc2626" },
        ].map(stat => (
          <div key={stat.label} className="card" style={{ padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: stat.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 24, color: stat.iconColor }}>{stat.icon}</span>
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{stat.value}</div>
              <div style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 500 }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* View Toggle */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, alignItems: "center" }}>
        {[{ value: "week" as const, label: "Week View" }, { value: "all" as const, label: "All Trips" }].map(m => (
          <button
            key={m.value}
            onClick={() => setViewMode(m.value)}
            style={{
              padding: "7px 16px", borderRadius: 8, border: "1.5px solid var(--primary)", fontSize: 13, fontWeight: 600, cursor: "pointer",
              background: viewMode === m.value ? "var(--primary)" : "transparent",
              color: viewMode === m.value ? "#fff" : "var(--primary)",
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {viewMode === "week" ? (
        <>
          {/* Week navigation */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <button className="btn-secondary" onClick={prevWeek} style={{ padding: "6px 12px" }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>chevron_left</span>
            </button>
            <div style={{ fontWeight: 700, fontSize: 16, flex: 1, textAlign: "center" }}>{weekLabel}</div>
            <button className="btn-secondary" onClick={nextWeek} style={{ padding: "6px 12px" }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>chevron_right</span>
            </button>
            <button className="btn-secondary" onClick={goToday} style={{ padding: "6px 14px", fontSize: 13 }}>Today</button>
          </div>

          {/* Week grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10, marginBottom: 24 }}>
            {weekDays.map((day, i) => {
              const iso = toISO(day);
              const dayTrips = tripsForDate(iso);
              const isToday = iso === today;
              return (
                <div
                  key={iso}
                  className="card"
                  style={{
                    padding: 12,
                    border: isToday ? "2px solid var(--primary)" : undefined,
                    minHeight: 160,
                  }}
                >
                  <div style={{ marginBottom: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      {DAY_NAMES[i]}
                    </div>
                    <div style={{
                      width: 32, height: 32, borderRadius: "50%", margin: "4px auto",
                      background: isToday ? "var(--primary)" : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: isToday ? "#fff" : "var(--foreground)" }}>
                        {day.getDate()}
                      </span>
                    </div>
                    {dayTrips.length > 0 && (
                      <div style={{ fontSize: 11, color: isToday ? "var(--primary)" : "var(--muted-foreground)", fontWeight: 600 }}>
                        {dayTrips.length} trip{dayTrips.length !== 1 ? "s" : ""}
                      </div>
                    )}
                  </div>
                  {loading ? (
                    <div style={{ height: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--muted-foreground)", animation: "spin 1s linear infinite" }}>progress_activity</span>
                    </div>
                  ) : dayTrips.length === 0 ? (
                    <div style={{ textAlign: "center", color: "var(--muted-foreground)", fontSize: 11, paddingTop: 8 }}>No trips</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {dayTrips.map(trip => {
                        const sc = STATUS_CONFIG[trip.status] ?? { badge: "badge-blue", label: trip.status };
                        return (
                          <div
                            key={trip.id}
                            style={{
                              padding: "6px 8px", borderRadius: 6,
                              background: trip.status === "active" ? "#dcfce7" : trip.status === "cancelled" ? "#fee2e2" : "var(--muted)",
                              borderLeft: `3px solid ${trip.status === "active" ? "#16a34a" : trip.status === "cancelled" ? "#dc2626" : "var(--primary)"}`,
                            }}
                          >
                            <div style={{ fontSize: 11, fontWeight: 700 }}>{fmt(trip.departureTime)}</div>
                            <div style={{ fontSize: 10, color: "var(--muted-foreground)", marginTop: 1 }}>
                              {trip.fromCity} → {trip.toCity}
                            </div>
                            <div style={{ fontSize: 10, color: "var(--muted-foreground)" }}>
                              {trip.bookedSeats}/{trip.totalSeats} · {trip.driverName ?? "No driver"}
                            </div>
                            <span className={`badge ${sc.badge}`} style={{ fontSize: 9, padding: "1px 4px", marginTop: 2, display: "inline-block" }}>
                              {sc.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Undated trips */}
          {undatedTrips.length > 0 && (
            <div className="card" style={{ marginBottom: 24 }}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20, color: "#d97706" }}>event_busy</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Unscheduled Trips</div>
                  <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>
                    {undatedTrips.length} trip{undatedTrips.length !== 1 ? "s" : ""} without a scheduled date — add dates via Trip Management
                  </div>
                </div>
                <Link href="/trips" className="btn-secondary" style={{ marginLeft: "auto", textDecoration: "none", fontSize: 12, padding: "5px 10px" }}>Manage</Link>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Route</th>
                      <th>Driver</th>
                      <th>Departure</th>
                      <th>Bookings</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {undatedTrips.map(trip => {
                      const sc = STATUS_CONFIG[trip.status] ?? { badge: "badge-blue", label: trip.status };
                      return (
                        <tr key={trip.id}>
                          <td>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{trip.routeName}</div>
                            <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{trip.fromCity} → {trip.toCity}</div>
                          </td>
                          <td style={{ fontSize: 13 }}>{trip.driverName ?? <span style={{ color: "var(--muted-foreground)" }}>Unassigned</span>}</td>
                          <td style={{ fontWeight: 700 }}>{fmt(trip.departureTime)}</td>
                          <td>
                            <strong>{trip.bookedSeats}</strong>
                            <span style={{ color: "var(--muted-foreground)" }}>/{trip.totalSeats}</span>
                          </td>
                          <td><span className={`badge ${sc.badge}`}>{sc.label}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        /* All trips flat list grouped by date */
        <div>
          {loading ? (
            <div style={{ padding: 48, textAlign: "center", color: "var(--muted-foreground)" }}>Loading trips...</div>
          ) : (() => {
            const byDate: Record<string, Trip[]> = {};
            trips.forEach(t => {
              const key = t.departureDate ?? "—";
              if (!byDate[key]) byDate[key] = [];
              byDate[key].push(t);
            });

            const sortedKeys = Object.keys(byDate).sort((a, b) => {
              if (a === "—") return 1;
              if (b === "—") return -1;
              return a.localeCompare(b);
            });

            return sortedKeys.map(dateKey => {
              const dayTrips = byDate[dateKey].sort((a, b) => a.departureTime.localeCompare(b.departureTime));
              const label = dateKey === "—" ? "No Date Assigned" : (() => {
                const d = new Date(dateKey + "T00:00:00");
                const dn = FULL_DAY_NAMES[d.getDay() === 0 ? 6 : d.getDay() - 1];
                return `${dn}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
              })();
              const isToday = dateKey === today;
              return (
                <div key={dateKey} className="card" style={{ marginBottom: 16, border: isToday ? "2px solid var(--primary)" : undefined }}>
                  <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
                    {isToday && <span className="badge badge-blue" style={{ fontSize: 11 }}>TODAY</span>}
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{label}</span>
                    <span style={{ color: "var(--muted-foreground)", fontSize: 13 }}>· {dayTrips.length} trip{dayTrips.length !== 1 ? "s" : ""}</span>
                  </div>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Route</th>
                        <th>Driver</th>
                        <th>Departure</th>
                        <th>Arrival</th>
                        <th>Bookings</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayTrips.map(trip => {
                        const sc = STATUS_CONFIG[trip.status] ?? { badge: "badge-blue", label: trip.status };
                        return (
                          <tr key={trip.id}>
                            <td>
                              <div style={{ fontWeight: 700, fontSize: 13 }}>{trip.routeName}</div>
                              <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{trip.fromCity} → {trip.toCity} · EGP {trip.price}</div>
                            </td>
                            <td>
                              {trip.driverName ? (
                                <div>
                                  <div style={{ fontSize: 13, fontWeight: 600 }}>{trip.driverName}</div>
                                  <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{trip.driverPhone}</div>
                                </div>
                              ) : (
                                <span style={{ color: "var(--muted-foreground)", fontSize: 12 }}>Unassigned</span>
                              )}
                            </td>
                            <td style={{ fontWeight: 700 }}>{fmt(trip.departureTime)}</td>
                            <td style={{ color: "#059669", fontWeight: 700 }}>{fmt(trip.arrivalTime)}</td>
                            <td>
                              <strong>{trip.bookedSeats}</strong>
                              <span style={{ color: "var(--muted-foreground)" }}>/{trip.totalSeats}</span>
                            </td>
                            <td><span className={`badge ${sc.badge}`}>{sc.label}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            });
          })()}
        </div>
      )}
    </div>
  );
}

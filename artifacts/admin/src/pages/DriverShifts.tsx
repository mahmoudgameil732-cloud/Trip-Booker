import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface ActiveShift {
  id: number;
  driverId: number;
  station: string;
  shiftPeriod: string;
  status: string;
  queueStatus: string;
  queuePosition: number;
  startedAt: string;
  endedAt: string | null;
  activeTripId: number | null;
  driverName: string | null;
  driverPhone: string | null;
  vehicleType: string | null;
  vehicleNumber: string | null;
}

const initials = (name: string) => (name ?? "??").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

const QUEUE_BADGE: Record<string, { label: string; color: string; bg: string }> = {
  in_queue: { label: "In Queue", color: "#a16207", bg: "#fef3c7" },
  in_trip: { label: "In Trip", color: "#1d4ed8", bg: "#dbeafe" },
  idle: { label: "Idle", color: "#64748b", bg: "#f1f5f9" },
};

export default function DriverShifts() {
  const [shifts, setShifts] = useState<ActiveShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [confirmEnd, setConfirmEnd] = useState<ActiveShift | null>(null);

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  function load() {
    setLoading(true);
    api.getActiveDriverShifts()
      .then(setShifts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function handleEndShift() {
    if (!confirmEnd) return;
    setEnding(confirmEnd.id);
    try {
      const res = await api.endDriverShift(confirmEnd.id);
      showToast(`✓ Shift ended for ${confirmEnd.driverName}. ${res.cancelledTrips ?? 0} trips cancelled and hidden from riders.`);
      setConfirmEnd(null);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to end shift", "error");
    } finally {
      setEnding(null);
    }
  }

  const now = new Date();
  const fmtDuration = (startedAt: string) => {
    const started = new Date(startedAt);
    const mins = Math.round((now.getTime() - started.getTime()) / 60000);
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m > 0 ? m + "m" : ""}`.trim();
  };

  return (
    <div>
      {toast && (
        <div style={{
          position: "fixed", top: 24, right: 24, padding: "12px 20px", borderRadius: 10,
          fontSize: 14, fontWeight: 600, zIndex: 1000, boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
          background: toast.type === "success" ? "#1e293b" : "#dc2626", color: "#fff",
        }}>
          {toast.msg}
        </div>
      )}

      {/* Confirm End Modal */}
      {confirmEnd && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--card)", borderRadius: 16, padding: 28, width: 480, boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>End Driver Shift?</div>
            <div style={{ color: "var(--muted-foreground)", fontSize: 14, marginBottom: 20 }}>
              This will end <strong>{confirmEnd.driverName}</strong>'s active shift and <strong>cancel all their scheduled trips</strong>. Riders will no longer see or book those trips.
            </div>
            <div style={{ padding: "12px 16px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", marginBottom: 20, fontSize: 13, color: "#dc2626" }}>
              ⚠ This action cannot be undone. All trips belonging to this driver (vehicle: <strong>{confirmEnd.vehicleNumber}</strong>) that are still scheduled or active will be cancelled.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                className="btn-danger"
                onClick={handleEndShift}
                disabled={ending === confirmEnd.id}
                style={{ flex: 1, justifyContent: "center" }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }}>stop_circle</span>
                {ending === confirmEnd.id ? "Ending..." : "End Shift & Cancel Trips"}
              </button>
              <button
                className="btn-secondary"
                onClick={() => setConfirmEnd(null)}
                style={{ flex: 1, justifyContent: "center" }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <div className="page-title">Active Driver Shifts</div>
          <div className="page-subtitle">
            {shifts.length} driver{shifts.length !== 1 ? "s" : ""} currently on shift · Ending a shift removes their trips from rider search
          </div>
        </div>
        <button className="btn-secondary" onClick={load} style={{ gap: 6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
          Refresh
        </button>
      </div>

      {/* How it works */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
        {[
          { icon: "play_circle", label: "Driver starts shift", desc: "Driver joins queue. Their trips become visible to riders in search.", color: "#059669", bg: "#d1fae5" },
          { icon: "stop_circle", label: "Admin ends shift", desc: "All driver's scheduled/active trips are cancelled and hidden from riders.", color: "#dc2626", bg: "#fee2e2" },
          { icon: "visibility_off", label: "Rider sees no trips", desc: "Cancelled trips are immediately removed from search results and booking.", color: "#64748b", bg: "#f1f5f9" },
        ].map(item => (
          <div key={item.label} className="card" style={{ padding: 20, display: "flex", gap: 14, alignItems: "flex-start" }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: item.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 24, color: item.color }}>{item.icon}</span>
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{item.label}</div>
              <div style={{ fontSize: 12, color: "var(--muted-foreground)", lineHeight: 1.5 }}>{item.desc}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        {loading ? (
          <div style={{ padding: 48, textAlign: "center", color: "var(--muted-foreground)" }}>Loading active shifts...</div>
        ) : shifts.length === 0 ? (
          <div style={{ padding: 64, textAlign: "center", color: "var(--muted-foreground)" }}>
            <span className="material-symbols-outlined" style={{ fontSize: 48, display: "block", marginBottom: 12 }}>directions_bus</span>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>No active driver shifts</div>
            <div style={{ fontSize: 14 }}>Drivers start shifts from the mobile app. Active shifts will appear here.</div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Shift</th>
                <th>Station</th>
                <th>Queue Status</th>
                <th>Duration</th>
                <th>Active Trip</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map(shift => {
                const qb = QUEUE_BADGE[shift.queueStatus] ?? { label: shift.queueStatus, color: "#64748b", bg: "#f1f5f9" };
                return (
                  <tr key={shift.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div className="avatar" style={{ background: "#e8f0fe", color: "var(--primary)", fontSize: 13 }}>
                          {initials(shift.driverName ?? "?")}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{shift.driverName ?? "Unknown"}</div>
                          <div style={{ fontSize: 11, color: "var(--muted-foreground)" }}>{shift.driverPhone}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{shift.vehicleNumber ?? "—"}</div>
                      <div style={{ fontSize: 11, color: "var(--muted-foreground)", textTransform: "capitalize" }}>{shift.vehicleType ?? "microbus"}</div>
                    </td>
                    <td>
                      <span className="badge badge-blue" style={{ textTransform: "capitalize" }}>{shift.shiftPeriod}</span>
                    </td>
                    <td style={{ fontSize: 13 }}>{shift.station || "—"}</td>
                    <td>
                      <span className="badge" style={{ background: qb.bg, color: qb.color }}>{qb.label}</span>
                    </td>
                    <td style={{ fontSize: 13, fontWeight: 600 }}>{fmtDuration(shift.startedAt)}</td>
                    <td>
                      {shift.activeTripId ? (
                        <span className="badge badge-blue">Trip #{shift.activeTripId}</span>
                      ) : (
                        <span style={{ color: "var(--muted-foreground)", fontSize: 12 }}>None</span>
                      )}
                    </td>
                    <td>
                      <button
                        onClick={() => setConfirmEnd(shift)}
                        disabled={ending === shift.id}
                        style={{
                          padding: "6px 12px", borderRadius: 8, border: "none",
                          background: "#fee2e2", color: "#dc2626", cursor: "pointer",
                          fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", gap: 4
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>stop_circle</span>
                        End Shift
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

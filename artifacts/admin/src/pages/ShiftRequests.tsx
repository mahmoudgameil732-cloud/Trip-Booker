import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface ShiftRequest {
  id: number;
  status: "pending" | "approved" | "rejected";
  shiftPeriod: string;
  firstDeparture: string;
  tripsPerDay: number;
  totalSeats: number;
  notes: string | null;
  createdAt: string;
  approvedAt: string | null;
  driverId: number;
  routeId: number;
  driverName: string;
  driverPhone: string;
  vehicleType: string;
  vehicleNumber: string;
  routeName: string;
  fromCity: string;
  toCity: string;
  durationMinutes: number;
  price: number;
}

function fmt12(t: string) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

const shiftLabel = (s: string) => ({ morning: "Morning", afternoon: "Afternoon", night: "Night", evening: "Evening" }[s] || s);

interface ShiftTemplate {
  id: number;
  name: string;
  routeId: number;
  shiftPeriod: string;
  firstDepartureTime: string;
  systemCount: number;
  roundTripCount: number;
  totalSeats: number;
  isActive: boolean;
}

export default function ShiftRequests() {
  const [requests, setRequests] = useState<ShiftRequest[]>([]);
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [rejectModal, setRejectModal] = useState<{ id: number; driverName: string } | null>(null);
  const [rejectNotes, setRejectNotes] = useState("");
  const [approveModal, setApproveModal] = useState<{ request: ShiftRequest } | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");

  const pending = requests.filter(r => r.status === "pending");
  const processed = requests.filter(r => r.status !== "pending");

  useEffect(() => {
    load();
  }, []);

  function load() {
    setLoading(true);
    Promise.all([api.getShiftRequests(), api.getShiftTemplates()])
      .then(([reqs, tmpl]) => { setRequests(reqs); setTemplates(tmpl); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  async function handleApprove() {
    if (!approveModal) return;
    const { request } = approveModal;
    setActionLoading(request.id);
    try {
      const templateId = selectedTemplateId ? parseInt(selectedTemplateId) : undefined;
      const res = await api.approveShiftRequest(request.id, templateId);
      showToast(`✓ Approved! ${res.tripsCreated} trips generated for ${request.driverName}.`);
      setApproveModal(null);
      setSelectedTemplateId("");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Approval failed", "error");
    } finally {
      setActionLoading(null);
    }
  }

  function openApproveModal(r: ShiftRequest) {
    // Pre-select a matching template if available
    const matchingTemplates = templates.filter(t => t.isActive && t.routeId === r.routeId);
    setSelectedTemplateId(matchingTemplates.length > 0 ? String(matchingTemplates[0].id) : "");
    setApproveModal({ request: r });
  }

  async function handleReject() {
    if (!rejectModal) return;
    setActionLoading(rejectModal.id);
    try {
      await api.rejectShiftRequest(rejectModal.id, rejectNotes);
      showToast("Request rejected and driver notified.");
      setRejectModal(null);
      setRejectNotes("");
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Rejection failed", "error");
    } finally {
      setActionLoading(null);
    }
  }

  const initials = (name: string) => name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "??";

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300 }}>
      <div style={{ color: "var(--muted-foreground)" }}>Loading...</div>
    </div>
  );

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

      {/* Approve Modal with Template Picker */}
      {approveModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--card)", borderRadius: 16, padding: 28, width: 520, boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4 }}>Approve Shift Request</div>
            <div style={{ color: "var(--muted-foreground)", fontSize: 14, marginBottom: 20 }}>
              Driver: <strong>{approveModal.request.driverName}</strong> · Route: <strong>{approveModal.request.routeName}</strong>
            </div>

            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Apply Shift Template (Timing Rules)
            </label>
            <select
              className="form-input"
              value={selectedTemplateId}
              onChange={e => setSelectedTemplateId(e.target.value)}
              style={{ marginBottom: 12, width: "100%" }}
            >
              <option value="">— Use driver's manual schedule —</option>
              {templates
                .filter(t => t.isActive)
                .map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {t.shiftPeriod} · {t.systemCount * t.roundTripCount * 2} trips · First: {t.firstDepartureTime}
                  </option>
                ))
              }
            </select>

            {selectedTemplateId ? (
              <div style={{ padding: "10px 14px", borderRadius: 10, background: "#e8f0fe", fontSize: 13, color: "#1e40af", marginBottom: 16 }}>
                <strong>Template selected:</strong> Trips will be generated using the template's timing equations.
                {templates.find(t => String(t.id) === selectedTemplateId) && (() => {
                  const t = templates.find(t => String(t.id) === selectedTemplateId)!;
                  return ` ${t.systemCount} systems × ${t.roundTripCount} round trips × 2 = ${t.systemCount * t.roundTripCount * 2} trips total.`;
                })()}
              </div>
            ) : (
              <div style={{ padding: "10px 14px", borderRadius: 10, background: "#fef9ec", fontSize: 13, color: "#a16207", marginBottom: 16 }}>
                <strong>No template:</strong> Trips will be generated using driver's submitted schedule ({approveModal.request.tripsPerDay} trips from {fmt12(approveModal.request.firstDeparture)}).
              </div>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button
                className="btn-success"
                onClick={handleApprove}
                disabled={actionLoading === approveModal.request.id}
                style={{ flex: 1, justifyContent: "center" }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                {actionLoading === approveModal.request.id ? "Approving..." : "Approve & Generate Trips"}
              </button>
              <button
                className="btn-secondary"
                onClick={() => { setApproveModal(null); setSelectedTemplateId(""); }}
                style={{ flex: 1, justifyContent: "center" }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {rejectModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--card)", borderRadius: 16, padding: 28, width: 440, boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
            <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 6 }}>Reject Shift Request</div>
            <div style={{ color: "var(--muted-foreground)", fontSize: 14, marginBottom: 20 }}>
              Rejecting request for <strong>{rejectModal.driverName}</strong>. This will notify the driver.
            </div>
            <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted-foreground)", display: "block", marginBottom: 6 }}>
              Reason (optional)
            </label>
            <textarea
              className="form-input"
              value={rejectNotes}
              onChange={e => setRejectNotes(e.target.value)}
              placeholder="Explain why the request is being rejected..."
              rows={3}
              style={{ resize: "vertical", width: "100%", boxSizing: "border-box" }}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button
                className="btn-danger"
                onClick={handleReject}
                disabled={actionLoading === rejectModal.id}
                style={{ flex: 1, justifyContent: "center" }}
              >
                {actionLoading === rejectModal.id ? "Rejecting..." : "Reject Request"}
              </button>
              <button
                className="btn-secondary"
                onClick={() => { setRejectModal(null); setRejectNotes(""); }}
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
          <div className="page-title">Driver Shift Requests</div>
          <div className="page-subtitle">
            {pending.length} pending · approve to auto-generate trips
          </div>
        </div>
        <button className="btn-secondary" onClick={load} style={{ gap: 6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>refresh</span>
          Refresh
        </button>
      </div>

      {/* Pending Requests */}
      {pending.length === 0 ? (
        <div style={{ textAlign: "center", padding: "48px 24px", color: "var(--muted-foreground)", marginBottom: 24 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: "block", marginBottom: 12 }}>check_circle</span>
          <div style={{ fontWeight: 600, fontSize: 16 }}>No pending requests</div>
          <div style={{ fontSize: 13 }}>All shift requests have been reviewed</div>
        </div>
      ) : (
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
            <span className="material-symbols-outlined" style={{ color: "#a16207", fontSize: 20 }}>pending</span>
            <span style={{ fontWeight: 700, fontSize: 15 }}>Pending Requests ({pending.length})</span>
          </div>
          <div style={{ padding: 0 }}>
            {pending.map(r => (
              <div key={r.id} style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "flex-start", gap: 20 }}>
                {/* Driver Info */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 200 }}>
                  <div className="avatar" style={{ background: "#fef3c7", color: "#a16207", fontSize: 14 }}>{initials(r.driverName || "?")}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{r.driverName || "Unknown"}</div>
                    <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{r.driverPhone}</div>
                    <div style={{ fontSize: 11, color: "var(--muted-foreground)", marginTop: 2 }}>{r.vehicleType === "microbus" ? "Microbus" : "Car"} · {r.vehicleNumber}</div>
                  </div>
                </div>

                {/* Request Details */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{r.routeName}</span>
                    <span className="badge badge-blue">{shiftLabel(r.shiftPeriod)}</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, auto)", gap: "6px 20px", fontSize: 12, color: "var(--muted-foreground)" }}>
                    <div><span className="material-symbols-outlined" style={{ fontSize: 13, verticalAlign: "middle" }}>place</span> {r.fromCity} → {r.toCity}</div>
                    <div><span className="material-symbols-outlined" style={{ fontSize: 13, verticalAlign: "middle" }}>schedule</span> First: {fmt12(r.firstDeparture)}</div>
                    <div><span className="material-symbols-outlined" style={{ fontSize: 13, verticalAlign: "middle" }}>directions_bus</span> {r.tripsPerDay} trips/day</div>
                    <div><span className="material-symbols-outlined" style={{ fontSize: 13, verticalAlign: "middle" }}>event_seat</span> {r.totalSeats} seats each</div>
                  </div>
                  {r.notes && (
                    <div style={{ marginTop: 8, fontSize: 12, color: "var(--muted-foreground)", fontStyle: "italic" }}>Note: {r.notes}</div>
                  )}
                  <div style={{ fontSize: 11, color: "var(--muted-foreground)", marginTop: 6 }}>
                    Submitted {new Date(r.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, flexShrink: 0 }}>
                  <button
                    className="btn-success"
                    onClick={() => openApproveModal(r)}
                    disabled={actionLoading === r.id}
                    style={{ padding: "8px 16px", fontSize: 13 }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                    {actionLoading === r.id ? "Approving..." : "Approve"}
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => setRejectModal({ id: r.id, driverName: r.driverName })}
                    disabled={actionLoading === r.id}
                    style={{ padding: "8px 16px", fontSize: 13 }}
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Processed Requests */}
      {processed.length > 0 && (
        <div className="card">
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
            <span className="material-symbols-outlined" style={{ color: "var(--muted-foreground)", fontSize: 20 }}>history</span>
            <span style={{ fontWeight: 700, fontSize: 15 }}>History ({processed.length})</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Route</th>
                <th>Shift</th>
                <th>Schedule</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {processed.map(r => (
                <tr key={r.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.driverName}</div>
                    <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{r.driverPhone}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.routeName}</div>
                    <div style={{ fontSize: 12, color: "var(--muted-foreground)" }}>{r.fromCity} → {r.toCity}</div>
                  </td>
                  <td><span className="badge badge-blue">{shiftLabel(r.shiftPeriod)}</span></td>
                  <td style={{ fontSize: 13 }}>
                    {fmt12(r.firstDeparture)} · {r.tripsPerDay} trips
                  </td>
                  <td>
                    <span className={`badge ${r.status === "approved" ? "badge-green" : "badge-red"}`}>
                      {r.status === "approved" ? "Approved" : "Rejected"}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: "var(--muted-foreground)" }}>
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

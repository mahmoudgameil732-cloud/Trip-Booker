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

export default function DriversApproval() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const pending = drivers.filter(d => !d.approved);
  const approved = drivers.filter(d => d.approved);

  useEffect(() => {
    api.getDrivers().then(setDrivers).catch(console.error).finally(() => setLoading(false));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleApprove = async (id: number, value: boolean) => {
    setActionLoading(id);
    try {
      await api.approveDriver(id, value);
      setDrivers(prev => prev.map(d => d.id === id ? { ...d, approved: value } : d));
      showToast(value ? "Driver approved successfully" : "Driver approval revoked");
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const initials = (name: string) => name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "??";
  const shiftLabel = (s: string) => ({ morning: "Morning", afternoon: "Afternoon", night: "Night" }[s] || s);
  const vehicleLabel = (v: string) => ({ microbus: "Microbus", car: "Car" }[v] || v);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300 }}>
      <div style={{ color: "var(--muted-foreground)" }}>Loading...</div>
    </div>
  );

  return (
    <div>
      {toast && (
        <div style={{ position: "fixed", top: 24, right: 24, background: "#1e293b", color: "#fff", padding: "12px 20px", borderRadius: 10, fontSize: 14, fontWeight: 600, zIndex: 1000, boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <div>
          <div className="page-title">Driver Approval</div>
          <div className="page-subtitle">{pending.length} pending approval{pending.length !== 1 ? "s" : ""}</div>
        </div>
      </div>

      {/* Pending */}
      {pending.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
            <span className="material-symbols-outlined" style={{ color: "#a16207", fontSize: 20 }}>pending</span>
            <span style={{ fontWeight: 700, fontSize: 15 }}>Pending Review ({pending.length})</span>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Vehicle</th>
                <th>Station</th>
                <th>Shift</th>
                <th>Applied</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map(d => (
                <tr key={d.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div className="avatar">{initials(d.name)}</div>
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
                  <td style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
                    {d.createdAt ? new Date(d.createdAt).toLocaleDateString() : "—"}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        className="btn-success"
                        onClick={() => handleApprove(d.id, true)}
                        disabled={actionLoading === d.id}
                        style={{ padding: "6px 12px", fontSize: 13 }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
                        Approve
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pending.length === 0 && (
        <div style={{ textAlign: "center", padding: "48px 24px", color: "var(--muted-foreground)", marginBottom: 24 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: "block", marginBottom: 12 }}>check_circle</span>
          <div style={{ fontWeight: 600, fontSize: 16 }}>No pending approvals</div>
          <div style={{ fontSize: 13 }}>All drivers have been reviewed</div>
        </div>
      )}

      {/* Approved */}
      <div className="card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
          <span className="material-symbols-outlined" style={{ color: "#15803d", fontSize: 20 }}>verified</span>
          <span style={{ fontWeight: 700, fontSize: 15 }}>Approved Drivers ({approved.length})</span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Driver</th>
              <th>Vehicle</th>
              <th>Station</th>
              <th>Rating</th>
              <th>Trips</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {approved.map(d => (
              <tr key={d.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="avatar" style={{ background: "#dcfce7", color: "#15803d" }}>{initials(d.name)}</div>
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
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 16, color: "#f59e0b" }}>star</span>
                    <span style={{ fontWeight: 600 }}>{d.rating || "N/A"}</span>
                  </div>
                </td>
                <td style={{ fontWeight: 600 }}>{d.totalTrips}</td>
                <td>
                  <button
                    className="btn-danger"
                    onClick={() => handleApprove(d.id, false)}
                    disabled={actionLoading === d.id}
                    style={{ padding: "6px 12px", fontSize: 13 }}
                  >
                    Revoke
                  </button>
                </td>
              </tr>
            ))}
            {approved.length === 0 && (
              <tr><td colSpan={6} style={{ textAlign: "center", color: "var(--muted-foreground)", padding: 24 }}>No approved drivers yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

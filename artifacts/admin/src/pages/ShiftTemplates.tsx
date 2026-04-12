import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface ShiftTemplate {
  id: number;
  name: string;
  routeId: number;
  shiftPeriod: string;
  firstDepartureTime: string;
  outboundDurationMinutes: number;
  returnDurationMinutes: number;
  loadingDurationMinutes: number;
  intervalMinutes: number;
  systemCount: number;
  roundTripCount: number;
  totalSeats: number;
  isActive: boolean;
  notes: string | null;
  createdAt: string;
  routeName: string | null;
  fromCity: string | null;
  toCity: string | null;
  durationMinutes: number | null;
  price: number | null;
}

interface Route { id: number; name: string; fromCity: string; toCity: string; durationMinutes: number; }
interface PreviewTrip { departureTime: string; arrivalTime: string; direction: string; }

function fmt(t: string) {
  if (!t) return t;
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

const shiftLabel = (s: string) => ({ morning: "Morning", afternoon: "Afternoon", night: "Night" }[s] || s);

const EMPTY_FORM = {
  name: "", routeId: "", shiftPeriod: "morning", firstDepartureTime: "07:00",
  outboundDurationMinutes: "45", returnDurationMinutes: "45", loadingDurationMinutes: "15",
  intervalMinutes: "30", systemCount: "5", roundTripCount: "1", totalSeats: "14", notes: "",
};

export default function ShiftTemplates() {
  const [templates, setTemplates] = useState<ShiftTemplate[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<ShiftTemplate | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [preview, setPreview] = useState<{ trips: PreviewTrip[]; templateId: number } | null>(null);

  useEffect(() => { load(); }, []);

  function load() {
    setLoading(true);
    Promise.all([api.getShiftTemplates(), api.getRoutes()])
      .then(([t, r]) => { setTemplates(t); setRoutes(r); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  function openCreate() {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowForm(true);
  }

  function openEdit(t: ShiftTemplate) {
    setEditTarget(t);
    setForm({
      name: t.name,
      routeId: String(t.routeId),
      shiftPeriod: t.shiftPeriod,
      firstDepartureTime: t.firstDepartureTime,
      outboundDurationMinutes: String(t.outboundDurationMinutes),
      returnDurationMinutes: String(t.returnDurationMinutes),
      loadingDurationMinutes: String(t.loadingDurationMinutes),
      intervalMinutes: String(t.intervalMinutes),
      systemCount: String(t.systemCount),
      roundTripCount: String(t.roundTripCount),
      totalSeats: String(t.totalSeats),
      notes: t.notes ?? "",
    });
    setError("");
    setShowForm(true);
  }

  function calcTotalTrips() {
    const sys = parseInt(form.systemCount) || 0;
    const rt = parseInt(form.roundTripCount) || 0;
    return sys * rt * 2;
  }

  // Calculate preview trips from form values directly
  function calcPreviewTrips(): PreviewTrip[] {
    const [startH, startM] = form.firstDepartureTime.split(":").map(Number);
    const startMin = startH * 60 + startM;
    const outMin = parseInt(form.outboundDurationMinutes) || 45;
    const retMin = parseInt(form.returnDurationMinutes) || 45;
    const loadMin = parseInt(form.loadingDurationMinutes) || 15;
    const intMin = parseInt(form.intervalMinutes) || 30;
    const sysCount = parseInt(form.systemCount) || 5;
    const rtCount = parseInt(form.roundTripCount) || 1;
    const cycleLen = outMin + loadMin + retMin + loadMin;
    const toHHMM = (total: number) => {
      const h = Math.floor(total / 60) % 24;
      const m = total % 60;
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    };
    const trips: PreviewTrip[] = [];
    for (let s = 0; s < sysCount; s++) {
      const systemStart = startMin + s * intMin;
      for (let r = 0; r < rtCount; r++) {
        const fwdDep = systemStart + r * cycleLen;
        const fwdArr = fwdDep + outMin;
        const retDep = fwdArr + loadMin;
        const retArr = retDep + retMin;
        trips.push({ departureTime: toHHMM(fwdDep), arrivalTime: toHHMM(fwdArr), direction: "forward" });
        trips.push({ departureTime: toHHMM(retDep), arrivalTime: toHHMM(retArr), direction: "return" });
      }
    }
    return trips;
  }

  async function handleSave() {
    if (!form.name.trim() || !form.routeId) { setError("Name and route are required"); return; }
    setSaving(true); setError("");
    try {
      if (editTarget) {
        await api.updateShiftTemplate(editTarget.id, form);
        showToast("Template updated successfully");
      } else {
        await api.createShiftTemplate(form);
        showToast("Template created! Drivers can now select it when submitting shift requests.");
      }
      setShowForm(false);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error saving template");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Delete this template? This cannot be undone.")) return;
    try {
      await api.deleteShiftTemplate(id);
      showToast("Template deleted");
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Error deleting template", "error");
    }
  }

  async function handleToggleActive(t: ShiftTemplate) {
    try {
      await api.updateShiftTemplate(t.id, { isActive: !t.isActive });
      load();
    } catch { }
  }

  const f = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [key]: e.target.value }));

  const previewTrips = calcPreviewTrips();

  return (
    <div>
      {toast && (
        <div style={{ position: "fixed", top: 24, right: 24, padding: "12px 20px", borderRadius: 10, fontSize: 14, fontWeight: 600, zIndex: 1000, boxShadow: "0 4px 12px rgba(0,0,0,0.2)", background: toast.type === "success" ? "#1e293b" : "#dc2626", color: "#fff" }}>
          {toast.msg}
        </div>
      )}

      <div className="page-header">
        <div>
          <div className="page-title">Shift Templates</div>
          <div className="page-subtitle">Define reusable timing rules — assign once, apply to any driver</div>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
          New Template
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="card" style={{ padding: 28, marginBottom: 24, border: "2px solid var(--primary)" }}>
          <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 20 }}>
            {editTarget ? `Edit: ${editTarget.name}` : "Create Shift Template"}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 20 }}>
            <div>
              <label className="field-label">Template Name *</label>
              <input className="form-input" placeholder="e.g. Morning Express" value={form.name} onChange={f("name")} />
            </div>
            <div>
              <label className="field-label">Route *</label>
              <select className="form-input" value={form.routeId} onChange={f("routeId")}>
                <option value="">-- Select Route --</option>
                {routes.map(r => <option key={r.id} value={r.id}>{r.name} ({r.fromCity} → {r.toCity})</option>)}
              </select>
            </div>
            <div>
              <label className="field-label">Shift Period</label>
              <select className="form-input" value={form.shiftPeriod} onChange={f("shiftPeriod")}>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="night">Night</option>
              </select>
            </div>
          </div>

          <div style={{ background: "var(--muted)", borderRadius: 12, padding: 20, marginBottom: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <span className="material-symbols-outlined" style={{ fontSize: 18, color: "var(--primary)" }}>calculate</span>
              Timing Equation / معادلة التوقيت
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
              <div>
                <label className="field-label">First Departure</label>
                <input className="form-input" type="time" value={form.firstDepartureTime} onChange={f("firstDepartureTime")} />
              </div>
              <div>
                <label className="field-label">Outbound Duration (min)</label>
                <input className="form-input" type="number" min={5} max={480} value={form.outboundDurationMinutes} onChange={f("outboundDurationMinutes")} />
              </div>
              <div>
                <label className="field-label">Return Duration (min)</label>
                <input className="form-input" type="number" min={5} max={480} value={form.returnDurationMinutes} onChange={f("returnDurationMinutes")} />
              </div>
              <div>
                <label className="field-label">Loading Time (min)</label>
                <input className="form-input" type="number" min={0} max={60} value={form.loadingDurationMinutes} onChange={f("loadingDurationMinutes")} />
              </div>
              <div>
                <label className="field-label">Interval Between Systems (min)</label>
                <input className="form-input" type="number" min={5} max={240} value={form.intervalMinutes} onChange={f("intervalMinutes")} />
              </div>
              <div>
                <label className="field-label">Number of Systems</label>
                <input className="form-input" type="number" min={1} max={20} value={form.systemCount} onChange={f("systemCount")} />
              </div>
              <div>
                <label className="field-label">Round Trips per System</label>
                <input className="form-input" type="number" min={1} max={10} value={form.roundTripCount} onChange={f("roundTripCount")} />
              </div>
              <div>
                <label className="field-label">Seats per Trip</label>
                <input className="form-input" type="number" min={1} max={100} value={form.totalSeats} onChange={f("totalSeats")} />
              </div>
            </div>

            <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
                → <strong>{calcTotalTrips()} trips total</strong> ({form.systemCount} systems × {form.roundTripCount} round trips × 2 directions)
              </span>
              <span style={{ fontSize: 13, color: "var(--muted-foreground)" }}>
                · Cycle: <strong>{(parseInt(form.outboundDurationMinutes) || 0) + (parseInt(form.loadingDurationMinutes) || 0) + (parseInt(form.returnDurationMinutes) || 0) + (parseInt(form.loadingDurationMinutes) || 0)}min</strong>
              </span>
            </div>
          </div>

          {/* Live Preview */}
          {form.firstDepartureTime && form.systemCount && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 18, color: "#059669" }}>preview</span>
                Live Trip Preview · {previewTrips.length} trips generated
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {previewTrips.map((t, i) => (
                  <div key={i} style={{
                    padding: "6px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600,
                    background: t.direction === "forward" ? "#e8f0fe" : "#fce7f3",
                    color: t.direction === "forward" ? "#1e40af" : "#9d174d",
                    border: `1px solid ${t.direction === "forward" ? "#bfdbfe" : "#fbcfe8"}`,
                  }}>
                    {fmt(t.departureTime)} → {fmt(t.arrivalTime)}
                    <span style={{ marginLeft: 4, opacity: 0.7 }}>{t.direction === "forward" ? "A→B" : "B→A"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ marginBottom: 16 }}>
            <label className="field-label">Notes (optional)</label>
            <textarea className="form-input" value={form.notes} onChange={f("notes")} rows={2} placeholder="Admin notes about this template..." style={{ resize: "vertical", width: "100%", boxSizing: "border-box" }} />
          </div>

          {error && <div style={{ color: "var(--destructive)", fontSize: 13, marginBottom: 12 }}>{error}</div>}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : editTarget ? "Update Template" : "Create Template"}
            </button>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Templates List */}
      {loading ? (
        <div style={{ padding: 48, textAlign: "center", color: "var(--muted-foreground)" }}>Loading templates...</div>
      ) : templates.length === 0 && !showForm ? (
        <div style={{ padding: 60, textAlign: "center", color: "var(--muted-foreground)" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 48, display: "block", marginBottom: 12 }}>schedule</span>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No shift templates yet</div>
          <div style={{ fontSize: 13 }}>Create a template to define reusable timing rules for driver shifts</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {templates.map(t => {
            const totalTrips = t.systemCount * t.roundTripCount * 2;
            return (
              <div key={t.id} className="card" style={{ padding: 24, opacity: t.isActive ? 1 : 0.6 }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 20 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                      <div style={{ fontWeight: 800, fontSize: 16 }}>{t.name}</div>
                      <span className={`badge ${t.shiftPeriod === "morning" ? "badge-blue" : t.shiftPeriod === "afternoon" ? "badge-warning" : "badge-purple"}`}>
                        {shiftLabel(t.shiftPeriod)}
                      </span>
                      <span className={`badge ${t.isActive ? "badge-green" : "badge-red"}`}>
                        {t.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--muted-foreground)", marginBottom: 12 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 14, verticalAlign: "middle" }}>route</span>
                      {" "}{t.routeName} · {t.fromCity} → {t.toCity}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, auto)", gap: "6px 20px", fontSize: 12 }}>
                      <div><span style={{ color: "var(--muted-foreground)" }}>First dep:</span> <strong>{fmt(t.firstDepartureTime)}</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Outbound:</span> <strong>{t.outboundDurationMinutes}min</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Return:</span> <strong>{t.returnDurationMinutes}min</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Loading:</span> <strong>{t.loadingDurationMinutes}min</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Interval:</span> <strong>{t.intervalMinutes}min</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Systems:</span> <strong>{t.systemCount}</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Round trips:</span> <strong>{t.roundTripCount}</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Total trips:</span> <strong style={{ color: "var(--primary)" }}>{totalTrips}</strong></div>
                      <div><span style={{ color: "var(--muted-foreground)" }}>Seats:</span> <strong>{t.totalSeats}</strong></div>
                    </div>

                    {t.notes && <div style={{ marginTop: 8, fontSize: 12, color: "var(--muted-foreground)", fontStyle: "italic" }}>{t.notes}</div>}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                    <button className="btn-secondary" onClick={() => openEdit(t)} style={{ padding: "7px 14px", fontSize: 13 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                      Edit
                    </button>
                    <button
                      onClick={() => handleToggleActive(t)}
                      style={{ padding: "7px 14px", fontSize: 13, borderRadius: 8, border: "1.5px solid", cursor: "pointer", fontWeight: 600, background: "transparent", borderColor: t.isActive ? "#d97706" : "#059669", color: t.isActive ? "#d97706" : "#059669" }}
                    >
                      {t.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button className="btn-danger" onClick={() => handleDelete(t.id)} style={{ padding: "7px 14px", fontSize: 13 }}>
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>delete</span>
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

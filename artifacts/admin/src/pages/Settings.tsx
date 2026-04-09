import { useState } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";

export default function Settings() {
  const { admin } = useAdminAuth();
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const sections = [
    {
      title: "General",
      icon: "settings",
      fields: [
        { label: "Platform Name", value: "Muasla (مواصلة)", type: "text" },
        { label: "Support Email", value: "support@muasla.com", type: "email" },
        { label: "Support Phone", value: "+20 100 000 0000", type: "tel" },
        { label: "Default Language", value: "Arabic", type: "select", options: ["Arabic", "English"] },
      ],
    },
    {
      title: "Booking Settings",
      icon: "book_online",
      fields: [
        { label: "Service Fee (EGP)", value: "5", type: "number" },
        { label: "Max Seats per Booking", value: "8", type: "number" },
        { label: "Advance Booking (days)", value: "30", type: "number" },
      ],
    },
    {
      title: "Driver Settings",
      icon: "directions_car",
      fields: [
        { label: "Auto-approve Drivers", value: "No", type: "select", options: ["Yes", "No"] },
        { label: "Minimum Rating to Drive", value: "3.5", type: "number" },
        { label: "Queue Timeout (minutes)", value: "30", type: "number" },
      ],
    },
    {
      title: "Notifications",
      icon: "notifications",
      fields: [
        { label: "Send Approval SMS", value: "Yes", type: "select", options: ["Yes", "No"] },
        { label: "Booking Confirmation", value: "Yes", type: "select", options: ["Yes", "No"] },
        { label: "Trip Reminder (minutes before)", value: "30", type: "number" },
      ],
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Settings</div>
          <div className="page-subtitle">Platform configuration and preferences</div>
        </div>
        <button className="btn-primary" onClick={handleSave}>
          {saved ? (
            <>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check</span>
              Saved!
            </>
          ) : (
            <>
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>save</span>
              Save Changes
            </>
          )}
        </button>
      </div>

      {/* Admin info */}
      <div className="card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 56, height: 56, background: "#dbeafe", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span className="material-symbols-outlined" style={{ color: "var(--primary)", fontSize: 28 }}>admin_panel_settings</span>
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>{admin?.name}</div>
            <div style={{ fontSize: 14, color: "var(--muted-foreground)" }}>{admin?.email}</div>
            <div style={{ fontSize: 12, color: "var(--muted-foreground)", marginTop: 2 }}>Super Administrator</div>
          </div>
          <button className="btn-outline" style={{ marginLeft: "auto", padding: "6px 12px", fontSize: 13 }}>
            Change Password
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {sections.map(section => (
          <div key={section.title} className="card">
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
              <span className="material-symbols-outlined" style={{ color: "var(--primary)", fontSize: 20 }}>{section.icon}</span>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{section.title}</span>
            </div>
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
              {section.fields.map(field => (
                <div key={field.label}>
                  <label className="form-label">{field.label}</label>
                  {field.type === "select" ? (
                    <select className="form-input" defaultValue={field.value}>
                      {field.options?.map(opt => <option key={opt}>{opt}</option>)}
                    </select>
                  ) : (
                    <input className="form-input" type={field.type} defaultValue={field.value} />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

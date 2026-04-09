import { useState } from "react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useLocation } from "wouter";

export default function Login() {
  const { login } = useAdminAuth();
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("admin@moasla.com");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      setLocation("/dashboard");
    } catch (err: any) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "var(--background)" }}>
      {/* Left panel */}
      <div style={{
        flex: "0 0 420px",
        background: "var(--primary)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 48,
        gap: 24,
      }}>
        <div style={{ width: 72, height: 72, background: "rgba(255,255,255,0.15)", borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span className="material-symbols-outlined" style={{ fontSize: 40, color: "#fff" }}>directions_bus</span>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ color: "#fff", fontSize: 32, fontWeight: 800, marginBottom: 8 }}>مواصلة</div>
          <div style={{ color: "rgba(255,255,255,0.7)", fontSize: 16 }}>Muasla Admin Dashboard</div>
        </div>
        <div style={{ marginTop: 32, color: "rgba(255,255,255,0.5)", fontSize: 13, textAlign: "center", lineHeight: 1.6 }}>
          Manage drivers, riders, routes, bookings, and the entire Muasla platform from one central dashboard.
        </div>
      </div>

      {/* Right panel */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 48 }}>
        <div style={{ width: "100%", maxWidth: 400 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Welcome back</h1>
          <p style={{ color: "var(--muted-foreground)", fontSize: 15, marginBottom: 32 }}>Sign in to your admin account</p>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div>
              <label className="form-label">Email address</label>
              <input
                className="form-input"
                type="email"
                placeholder="admin@moasla.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="form-label">Password</label>
              <input
                className="form-input"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            {error && (
              <div style={{ background: "#fee2e2", color: "#dc2626", padding: "10px 14px", borderRadius: 8, fontSize: 14 }}>
                {error}
              </div>
            )}

            <button className="btn-primary" type="submit" disabled={loading} style={{ padding: "12px 20px", fontSize: 15, justifyContent: "center" }}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div style={{ marginTop: 24, padding: "14px 16px", background: "var(--muted)", borderRadius: 8, fontSize: 13 }}>
            <div style={{ fontWeight: 600, marginBottom: 4, color: "var(--muted-foreground)" }}>Demo credentials</div>
            <div>Email: <strong>admin@moasla.com</strong></div>
            <div>Password: <strong>admin123</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}

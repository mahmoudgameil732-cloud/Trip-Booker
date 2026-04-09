const API_BASE = "/api-server/api";

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(err.error || `HTTP ${response.status}`);
  }
  return response.json();
}

export const api = {
  adminLogin: (email: string, password: string) =>
    request("/admin/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  getStats: () => request("/admin/stats"),

  getDrivers: () => request("/admin/drivers"),
  approveDriver: (id: number, approved: boolean) =>
    request(`/admin/drivers/${id}/approve`, { method: "PATCH", body: JSON.stringify({ approved }) }),

  getRiders: () => request("/admin/riders"),
  getBookings: () => request("/admin/bookings"),
  getTrips: () => request("/admin/trips"),
  getQueue: () => request("/admin/queue"),
  getRoutes: () => request("/admin/routes"),
};

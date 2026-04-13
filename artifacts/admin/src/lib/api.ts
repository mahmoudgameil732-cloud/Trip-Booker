const API_BASE = "/api";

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

  // Stations
  getStations: () => request("/admin/stations"),
  createStation: (data: { name: string; city: string }) =>
    request("/admin/stations", { method: "POST", body: JSON.stringify(data) }),
  updateStation: (id: number, data: { name?: string; city?: string }) =>
    request(`/admin/stations/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteStation: (id: number) =>
    request(`/admin/stations/${id}`, { method: "DELETE" }),

  // Routes
  getRoutes: () => request("/admin/routes"),
  createRoute: (data: {
    name?: string; fromCity: string; toCity: string;
    fromStationId?: number | null; toStationId?: number | null;
    price: number; durationMinutes: number; loadingMinutes?: number;
  }) => request("/admin/routes", { method: "POST", body: JSON.stringify(data) }),
  updateRoute: (id: number, data: Record<string, unknown>) =>
    request(`/admin/routes/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteRoute: (id: number) =>
    request(`/admin/routes/${id}`, { method: "DELETE" }),

  // Trips
  getTrips: () => request("/admin/trips"),
  createTrip: (data: {
    routeId: number; departureDate?: string; departureTime: string; shiftPeriod?: string;
    vehicleLabel?: string; direction?: string; totalSeats?: number;
  }) => request("/admin/trips", { method: "POST", body: JSON.stringify(data) }),
  generateShift: (data: {
    routeId: number; shiftPeriod: string; vehicles: number;
    tripsPerVehicle: number; firstDeparture: string; totalSeats?: number;
  }) => request("/admin/trips/generate-shift", { method: "POST", body: JSON.stringify(data) }),
  updateTrip: (id: number, data: Record<string, unknown>) =>
    request(`/admin/trips/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteTrip: (id: number) =>
    request(`/admin/trips/${id}`, { method: "DELETE" }),

  // Existing
  getDrivers: () => request("/admin/drivers"),
  approveDriver: (id: number, approved: boolean) =>
    request(`/admin/drivers/${id}/approve`, { method: "PATCH", body: JSON.stringify({ approved }) }),
  getRiders: () => request("/admin/riders"),
  getBookings: () => request("/admin/bookings"),

  // Shift Requests
  getShiftRequests: () => request("/admin/shift-requests"),
  approveShiftRequest: (id: number, shiftTemplateId?: number) =>
    request(`/admin/shift-requests/${id}/approve`, { method: "PATCH", body: JSON.stringify({ shiftTemplateId }) }),
  rejectShiftRequest: (id: number, notes?: string) =>
    request(`/admin/shift-requests/${id}/reject`, { method: "PATCH", body: JSON.stringify({ notes }) }),

  // Driver Shifts (Active Sessions)
  getActiveDriverShifts: () => request("/shifts/active"),
  endDriverShift: (id: number) =>
    request(`/shifts/${id}/end`, { method: "POST" }),

  // Shift Templates
  getShiftTemplates: () => request("/admin/shift-templates"),
  createShiftTemplate: (data: Record<string, unknown>) =>
    request("/admin/shift-templates", { method: "POST", body: JSON.stringify(data) }),
  updateShiftTemplate: (id: number, data: Record<string, unknown>) =>
    request(`/admin/shift-templates/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteShiftTemplate: (id: number) =>
    request(`/admin/shift-templates/${id}`, { method: "DELETE" }),
  previewShiftTemplate: (id: number) =>
    request(`/admin/shift-templates/${id}/preview`),

  // Route Systems
  getRouteSystems: (routeId?: number) => {
    const params = routeId ? `?routeId=${routeId}` : "";
    return request(`/route-systems${params}`);
  },
  createRouteSystem: (data: { routeId: number; name: string; departureTime: string; shiftType: string }) =>
    request("/route-systems", { method: "POST", body: JSON.stringify(data) }),
  deleteRouteSystem: (id: number) =>
    request(`/route-systems/${id}`, { method: "DELETE" }),
  toggleRouteSystem: (id: number, isActive: boolean) =>
    request(`/route-systems/${id}`, { method: "PATCH", body: JSON.stringify({ isActive }) }),

  // Clear Old Trips
  clearOldTrips: () =>
    request("/admin/trips/clear-old", { method: "DELETE" }),
};

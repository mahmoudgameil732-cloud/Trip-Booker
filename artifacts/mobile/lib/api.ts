const API_PORT = 8080;

function getBaseUrl() {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (!domain || domain.includes("localhost") || domain.includes("127.0.0.1")) {
    return `http://localhost:${API_PORT}/api`;
  }
  // Use standard HTTPS (no port) so Android/iOS go through the main Replit dev URL.
  // The Replit proxy on external port 80 forwards /api requests to the API server.
  return `https://${domain}/api`;
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${getBaseUrl()}${path}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
      signal: controller.signal,
      ...options,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? `Request failed: ${res.status}`);
    return data as T;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Connection timed out. Please check your internet and try again.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export interface ApiUser {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  role: "rider" | "driver" | null;
}

export interface ApiDriver {
  id: number;
  userId: number;
  vehicleType: "microbus" | "car";
  vehicleNumber: string;
  station: string;
  shift: "morning" | "afternoon" | "night";
  approved: boolean;
  rating: string | null;
  totalTrips: number;
}

export interface ApiStation {
  id: number;
  name: string;
  city: string;
}

export interface ApiRoute {
  id: number;
  name: string;
  fromCity: string;
  toCity: string;
  price: number;
  durationMinutes: number;
  loadingMinutes: number;
  fromStationId: number | null;
  toStationId: number | null;
}

export interface ApiBookingRider {
  id: number;
  seats: number;
  seatNumbers: string;
  riderId: number;
  totalPrice: number;
  status: string;
  confirmedByDriver: boolean;
  paymentMethod: string | null;
  paymentStatus: string | null;
  bookingCode: string | null;
  riderName: string | null;
  riderPhone: string | null;
}

export interface ApiTrip {
  id: number;
  departureDate?: string | null;
  departureTime: string;
  arrivalTime: string | null;
  shiftPeriod: string | null;
  vehicleLabel: string | null;
  direction: string | null;
  status: string;
  totalSeats: number;
  routeId: number;
  driverId?: number | null;
  routeName: string;
  fromCity: string;
  toCity: string;
  price: number;
  durationMinutes: number;
  loadingMinutes: number;
  driverName: string | null;
  driverPhone?: string | null;
  vehicleNumber?: string | null;
  bookedSeats: number;
  availableSeats: number;
  takenSeatNums?: number[];
  bookings?: ApiBookingRider[];
}

export interface ApiBooking {
  id: number;
  seats: number;
  seatNumbers: string;
  totalPrice: number;
  status: string;
  bookingCode: string | null;
  confirmedByDriver: boolean;
  createdAt: string;
  tripId: number;
  departureTime: string;
  arrivalTime: string | null;
  tripStatus: string;
  driverId: number | null;
  routeName: string;
  fromCity: string;
  toCity: string;
  price: number;
  durationMinutes: number;
}

export interface ApiShiftTemplate {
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
}

export interface ApiShift {
  id: number;
  driverId: number;
  station: string;
  shiftPeriod: string;
  status: string;
  activeTripId: number | null;
  queueStatus: string;
  queuePosition: number;
  startedAt: string;
  endedAt: string | null;
}

export interface ApiShiftRequest {
  id: number;
  driverId: number;
  routeId: number;
  shiftPeriod: string;
  status: "pending" | "approved" | "rejected";
  firstDeparture: string;
  tripsPerDay: number;
  totalSeats: number;
  notes: string | null;
  createdAt: string;
  approvedAt: string | null;
  routeName: string | null;
  fromCity: string | null;
  toCity: string | null;
  durationMinutes: number | null;
  loadingMinutes: number | null;
  price: number | null;
}

export interface ApiRating {
  id: number;
  score: number;
  comment: string | null;
  raterRole: string;
  tripId: number;
  createdAt: string;
  raterName: string | null;
}

export interface ApiRouteSystem {
  id: number;
  routeId: number;
  name: string;
  departureTime: string;
  shiftType: string;
  isActive: boolean;
  createdAt: string;
  routeName: string | null;
}

export const api = {
  auth: {
    signup: (data: {
      name: string;
      phone: string;
      email?: string;
      password: string;
      role: "rider" | "driver";
    }) =>
      request<{ user: ApiUser; sessionToken: string; driver: ApiDriver | null }>("/auth/signup", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    login: (data: { phone: string; password: string }) =>
      request<{ user: ApiUser; sessionToken: string; driver: ApiDriver | null }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    updateRole: (data: {
      sessionToken: string;
      role: "rider" | "driver";
      vehicleType?: string;
      station?: string;
      shift?: string;
    }) =>
      request<{ user: ApiUser; driver: ApiDriver | null }>("/auth/role", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${data.sessionToken}` },
        body: JSON.stringify({ role: data.role, vehicleType: data.vehicleType, station: data.station, shift: data.shift }),
      }),
  },

  trips: {
    getStations: () => request<ApiStation[]>("/trips/stations"),
    getRoutes: (activeShiftsOnly?: boolean) =>
      request<ApiRoute[]>(`/trips/routes${activeShiftsOnly ? "?activeShiftsOnly=1" : ""}`),
    getAllRoutes: () => request<ApiRoute[]>("/trips/routes"),
    confirmDriverReadiness: (tripId: number) =>
      request<{ trip: ApiTrip; notified: number }>(`/trips/${tripId}/driver-confirm`, { method: "PATCH" }),
    search: (from?: string, to?: string) => {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      return request<ApiTrip[]>(`/trips?${params.toString()}`);
    },
    getById: (id: number) => request<ApiTrip>(`/trips/${id}`),
    getDriverTrips: (driverId: number) => request<ApiTrip[]>(`/trips/driver/${driverId}`),
    updateStatus: (tripId: number, status: string) =>
      request<{ trip: ApiTrip }>(`/trips/${tripId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    getReport: (tripId: number) => request<{
      trip: {
        id: number; departureTime: string; arrivalTime: string | null;
        status: string; totalSeats: number; routeName: string;
        fromCity: string; toCity: string; price: number; durationMinutes: number;
        vehicleLabel: string | null; shiftPeriod: string | null;
      };
      stats: {
        totalSeats: number; bookedSeats: number; availableSeats: number;
        totalRiders: number; boardedCount: number; notCheckedIn: number;
        noShowCount: number; cancelledCount: number; totalEarnings: number;
        paymentBreakdown: Record<string, { count: number; total: number }>;
      };
      bookings: ApiBookingRider[];
      cancelledBookings: ApiBookingRider[];
    }>(`/trips/${tripId}/report`),
    updateBookingStatus: (tripId: number, bookingId: number, status: string) =>
      request<{ booking: ApiBookingRider }>(`/trips/${tripId}/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
  },

  bookings: {
    create: (data: {
      riderId: number;
      tripId: number;
      seats: number;
      seatNumbers: number[];
      totalPrice: number;
      paymentMethod?: string;
      paymentStatus?: string;
    }) =>
      request<{ booking: ApiBooking }>("/bookings", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getMy: (riderId: number) => request<ApiBooking[]>(`/bookings/my/${riderId}`),
    cancel: (bookingId: number, riderId: number) =>
      request<{ booking: ApiBooking }>(`/bookings/${bookingId}/cancel`, {
        method: "PATCH",
        body: JSON.stringify({ riderId }),
      }),
    verifyCode: (code: string, tripId?: number) =>
      request<{ booking: ApiBooking & { riderName: string; riderPhone: string } }>("/bookings/verify-code", {
        method: "POST",
        body: JSON.stringify({ code, tripId }),
      }),
  },

  shifts: {
    create: (data: { driverId: number; station: string; shiftPeriod: string; routeId?: number }) =>
      request<{ shift: ApiShift; restored: boolean }>("/shifts", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getActive: (driverId: number) =>
      request<{ shift: ApiShift; activeTrip: ApiTrip | null }>(`/shifts/driver/${driverId}/active`),
    update: (shiftId: number, data: Partial<{
      queueStatus: string;
      queuePosition: number;
      activeTripId: number | null;
      status: string;
    }>) =>
      request<{ shift: ApiShift }>(`/shifts/${shiftId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    end: (shiftId: number) =>
      request<{ shift: ApiShift }>(`/shifts/${shiftId}/end`, {
        method: "POST",
      }),
  },

  notifications: {
    getAll: (userId: number) => request<unknown[]>(`/notifications/${userId}`),
    markRead: (id: number) =>
      request<{ success: boolean }>(`/notifications/${id}/read`, { method: "PATCH" }),
    markAllRead: (userId: number) =>
      request<{ success: boolean }>(`/notifications/read-all/${userId}`, { method: "PATCH" }),
  },

  shiftRequests: {
    submit: (data: {
      driverId: number;
      routeId: number;
      shiftPeriod: string;
      firstDeparture: string;
      tripsPerDay: number;
      totalSeats: number;
      notes?: string;
      shiftTemplateId?: number;
      systemId?: number;
    }) =>
      request<{ request: ApiShiftRequest }>("/shift-requests", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getForDriver: (driverId: number) =>
      request<ApiShiftRequest[]>(`/shift-requests/driver/${driverId}`),
    cancel: (id: number) =>
      request<{ success: boolean }>(`/shift-requests/${id}/cancel`, { method: "PATCH" }),
  },

  routeSystems: {
    getByRoute: (routeId: number, shiftType?: string) => {
      const params = new URLSearchParams({ routeId: String(routeId) });
      if (shiftType) params.set("shiftType", shiftType);
      return request<ApiRouteSystem[]>(`/route-systems?${params.toString()}`);
    },
  },

  shiftTemplates: {
    getAll: () => request<ApiShiftTemplate[]>("/shift-templates?activeOnly=1"),
    getForRoute: (routeId: number) => request<ApiShiftTemplate[]>(`/shift-templates?routeId=${routeId}&activeOnly=1`),
  },

  ratings: {
    submit: (data: {
      raterId: number;
      rateeId: number;
      tripId: number;
      bookingId?: number;
      score: number;
      comment?: string;
      raterRole: "rider" | "driver";
    }) =>
      request<{ rating: ApiRating }>("/ratings", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    check: (raterId: number, tripId: number) =>
      request<{ hasRated: boolean }>(`/ratings/check/${raterId}/${tripId}`),
    getForDriver: (driverId: number) =>
      request<ApiRating[]>(`/ratings/driver/${driverId}`),
  },
};

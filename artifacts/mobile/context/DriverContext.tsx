import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api, type ApiDriver, type ApiShift, type ApiTrip, type ApiUser } from "@/lib/api";

// ─── Feature Flag ──────────────────────────────────────────────────────────────
// Set to false to disable queue system and rely entirely on trip schedule
export const QUEUE_ENABLED = false;

export type VehicleType = "microbus" | "car";
export type ShiftPeriod = "morning" | "afternoon" | "night";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type QueueStatus = "idle" | "in_queue" | "loading" | "departed";
export type TripStatus = "none" | "pre_departure" | "active" | "completed";

export interface DriverProfile {
  id: string;
  dbId?: number;
  name: string;
  phone: string;
  email: string;
  country: string;
  station: string;
  vehicleType: VehicleType;
  vehicleNumber: string;
  shift: ShiftPeriod;
  approvalStatus: ApprovalStatus;
  rating: number;
  totalTrips: number;
  joinedAt: string;
}

export interface QueueInfo {
  status: QueueStatus;
  position: number;
  totalDrivers: number;
  estimatedWaitMinutes: number;
}

export interface ActiveTrip {
  id: string;
  dbId?: number;
  route: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime?: string;
  durationMinutes?: number;
  loadingMinutes?: number;
  totalSeats: number;
  bookedSeats: number;
  earnings: number;
  startedAt: string | null;
}

interface DriverContextType {
  driver: DriverProfile | null;
  queue: QueueInfo;
  activeTrip: ActiveTrip | null;
  activeShiftId: number | null;
  shiftEndedExternally: boolean;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<boolean>;
  signup: (data: Partial<DriverProfile> & { password: string }) => Promise<void>;
  hydrateFromAuth: (user: ApiUser, driverRecord: ApiDriver) => Promise<void>;
  logout: () => Promise<void>;
  joinQueue: () => Promise<void>;
  leaveQueue: () => void;
  markArrived: () => void;
  selectTripForDeparture: (trip: ApiTrip) => void;
  startTrip: () => Promise<void>;
  arriveAtDestination: () => Promise<void>;
  endTrip: () => Promise<void>;
  endShift: () => Promise<void>;
  clearEndedShift: () => void;
  updateShift: (shift: ShiftPeriod) => void;
}

const DRIVER_STORAGE_KEY = "@muasla_driver";
const SHIFT_ID_KEY = "@muasla_shift_id";

const DEFAULT_QUEUE: QueueInfo = {
  status: "idle",
  position: 0,
  totalDrivers: 18,
  estimatedWaitMinutes: 0,
};

const DriverContext = createContext<DriverContextType | null>(null);

function tripFromApiTrip(trip: ApiTrip): ActiveTrip {
  return {
    id: String(trip.id),
    dbId: trip.id,
    route: trip.routeName ?? `${trip.fromCity} → ${trip.toCity}`,
    from: trip.fromCity ?? "",
    to: trip.toCity ?? "",
    departureTime: trip.departureTime,
    arrivalTime: trip.arrivalTime ?? undefined,
    durationMinutes: trip.durationMinutes,
    loadingMinutes: trip.loadingMinutes,
    totalSeats: trip.totalSeats ?? 14,
    bookedSeats: trip.bookedSeats ?? 0,
    earnings: 0,
    startedAt: null,
  };
}

function queueFromShift(shift: ApiShift): QueueInfo {
  const statusMap: Record<string, QueueStatus> = {
    in_queue: "in_queue",
    loading: "loading",
    departed: "departed",
    idle: "idle",
  };
  return {
    status: statusMap[shift.queueStatus] ?? "in_queue",
    position: shift.queuePosition ?? 1,
    totalDrivers: 18,
    estimatedWaitMinutes: (shift.queuePosition ?? 1) * 3,
  };
}

export function DriverProvider({ children }: { children: React.ReactNode }) {
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [queue, setQueue] = useState<QueueInfo>(DEFAULT_QUEUE);
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(null);
  const [activeShiftId, setActiveShiftId] = useState<number | null>(null);
  const [shiftEndedExternally, setShiftEndedExternally] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const driverRef = useRef<DriverProfile | null>(null);
  const activeShiftIdRef = useRef<number | null>(null);

  useEffect(() => { driverRef.current = driver; }, [driver]);
  useEffect(() => { activeShiftIdRef.current = activeShiftId; }, [activeShiftId]);

  // Poll every 30s to detect if admin ended the shift externally
  useEffect(() => {
    const timer = setInterval(async () => {
      const d = driverRef.current;
      const sid = activeShiftIdRef.current;
      if (!d?.dbId || !sid) return;
      try {
        await api.shifts.getActive(d.dbId);
      } catch {
        // 404 means shift is no longer active — it was ended externally
        setShiftEndedExternally(true);
        setActiveShiftId(null);
        activeShiftIdRef.current = null;
        setActiveTrip(null);
        setQueue(DEFAULT_QUEUE);
        await AsyncStorage.removeItem(SHIFT_ID_KEY);
      }
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(DRIVER_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const profile: DriverProfile = JSON.parse(raw);
          setDriver(profile);
          if (profile.dbId) {
            restoreActiveShift(profile.dbId);
          } else {
            setIsLoading(false);
          }
        } catch {
          setDriver(null);
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    });
  }, []);

  async function restoreActiveShift(driverDbId: number) {
    try {
      const { shift, activeTrip: apiTrip } = await api.shifts.getActive(driverDbId);
      setActiveShiftId(shift.id);
      await AsyncStorage.setItem(SHIFT_ID_KEY, String(shift.id));
      setQueue(queueFromShift(shift));
      if (apiTrip) {
        setActiveTrip(tripFromApiTrip(apiTrip));
      }
    } catch {
      // No active shift — that's fine
    } finally {
      setIsLoading(false);
    }
  }

  const saveDriver = async (profile: DriverProfile) => {
    await AsyncStorage.setItem(DRIVER_STORAGE_KEY, JSON.stringify(profile));
    setDriver(profile);
  };

  const hydrateFromAuth = useCallback(async (user: ApiUser, driverRecord: ApiDriver): Promise<void> => {
    const profile: DriverProfile = {
      id: String(user.id),
      dbId: driverRecord.id,
      name: user.name,
      phone: user.phone,
      email: user.email ?? "",
      country: "Egypt",
      station: driverRecord.station ?? "Ramses Square Central",
      vehicleType: (driverRecord.vehicleType ?? "microbus") as VehicleType,
      vehicleNumber: driverRecord.vehicleNumber ?? "#0000",
      shift: (driverRecord.shift ?? "morning") as ShiftPeriod,
      approvalStatus: driverRecord.approved ? "approved" : "pending",
      rating: parseFloat(driverRecord.rating ?? "0") || 0,
      totalTrips: driverRecord.totalTrips ?? 0,
      joinedAt: new Date().toISOString().split("T")[0],
    };
    await saveDriver(profile);
    if (driverRecord.id) {
      await restoreActiveShift(driverRecord.id);
    }
  }, []);

  const login = useCallback(async (phone: string, password: string): Promise<boolean> => {
    if (!phone.trim() || !password.trim()) return false;
    try {
      const { user, driver: driverRecord } = await api.auth.login({ phone, password });
      if (user.role !== "driver") return false;

      const profile: DriverProfile = {
        id: String(user.id),
        dbId: driverRecord?.id,
        name: user.name,
        phone: user.phone,
        email: user.email ?? "",
        country: "Egypt",
        station: driverRecord?.station ?? "Ramses Square Central",
        vehicleType: (driverRecord?.vehicleType ?? "microbus") as VehicleType,
        vehicleNumber: driverRecord?.vehicleNumber ?? "#0000",
        shift: (driverRecord?.shift ?? "morning") as ShiftPeriod,
        approvalStatus: driverRecord?.approved ? "approved" : "pending",
        rating: parseFloat(driverRecord?.rating ?? "0") || 0,
        totalTrips: driverRecord?.totalTrips ?? 0,
        joinedAt: new Date().toISOString().split("T")[0],
      };
      await saveDriver(profile);
      if (driverRecord?.id) {
        await restoreActiveShift(driverRecord.id);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const signup = useCallback(async (data: Partial<DriverProfile> & { password: string }) => {
    const { user, driver: driverRecord } = await api.auth.signup({
      name: data.name ?? "",
      phone: data.phone ?? "",
      email: data.email,
      password: data.password,
      role: "driver",
    });

    const profile: DriverProfile = {
      id: String(user.id),
      dbId: driverRecord?.id,
      name: user.name,
      phone: user.phone,
      email: (user.email) ?? "",
      country: data.country ?? "Egypt",
      station: driverRecord?.station ?? data.station ?? "Ramses Square Central",
      vehicleType: (driverRecord?.vehicleType ?? data.vehicleType ?? "microbus") as VehicleType,
      vehicleNumber: driverRecord?.vehicleNumber ?? "#0000",
      shift: (driverRecord?.shift ?? data.shift ?? "morning") as ShiftPeriod,
      approvalStatus: "pending",
      rating: 0,
      totalTrips: 0,
      joinedAt: new Date().toISOString().split("T")[0],
    };
    await saveDriver(profile);
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(DRIVER_STORAGE_KEY);
    await AsyncStorage.removeItem(SHIFT_ID_KEY);
    setDriver(null);
    setQueue(DEFAULT_QUEUE);
    setActiveTrip(null);
    setActiveShiftId(null);
  }, []);

  const joinQueue = useCallback(async () => {
    if (!driver?.dbId) {
      // No DB record — just mark as ready
      setQueue({ status: QUEUE_ENABLED ? "in_queue" : "loading", position: 1, totalDrivers: 1, estimatedWaitMinutes: 0 });
      return;
    }

    try {
      // POST /shifts always creates a brand-new record (never restores old)
      const { shift } = await api.shifts.create({
        driverId: driver.dbId,
        station: driver.station,
        shiftPeriod: driver.shift,
      });
      setActiveShiftId(shift.id);
      activeShiftIdRef.current = shift.id;
      await AsyncStorage.setItem(SHIFT_ID_KEY, String(shift.id));

      if (QUEUE_ENABLED) {
        // Full queue flow: track position via legacy queue API
        setQueue(queueFromShift(shift));
        api.queue.join(driver.dbId, driver.station).then((res) => {
          setQueue((q) => ({
            ...q,
            position: res.totalDrivers,
            totalDrivers: res.totalDrivers,
            estimatedWaitMinutes: res.totalDrivers * 3,
          }));
        }).catch(() => {});
      } else {
        // Queue disabled: go straight to "ready to depart" state
        setQueue({ status: "loading", position: 1, totalDrivers: 1, estimatedWaitMinutes: 0 });
        api.shifts.update(shift.id, { queueStatus: "loading" }).catch(() => {});
      }
    } catch {
      setQueue({ status: QUEUE_ENABLED ? "in_queue" : "loading", position: 1, totalDrivers: 1, estimatedWaitMinutes: 0 });
    }
  }, [driver]);

  const leaveQueue = useCallback(() => {
    if (QUEUE_ENABLED && driver?.dbId) {
      api.queue.leave(driver.dbId).catch(() => {});
    }
    if (activeShiftId) {
      api.shifts.update(activeShiftId, { queueStatus: "idle" }).catch(() => {});
    }
    setQueue(DEFAULT_QUEUE);
  }, [driver, activeShiftId]);

  const markArrived = useCallback(() => {
    if (QUEUE_ENABLED && driver?.dbId) {
      api.queue.updateStatus(driver.dbId, "loading").catch(() => {});
    }
    if (activeShiftId) {
      api.shifts.update(activeShiftId, { queueStatus: "loading" }).catch(() => {});
    }
    setQueue((q) => ({ ...q, status: "loading", position: 1, estimatedWaitMinutes: 2 }));
  }, [driver, activeShiftId]);

  const selectTripForDeparture = useCallback((trip: ApiTrip) => {
    const at = tripFromApiTrip(trip);
    setActiveTrip(at);
    if (activeShiftId) {
      api.shifts.update(activeShiftId, { activeTripId: trip.id, queueStatus: "loading" }).catch(() => {});
    }
  }, [activeShiftId]);

  const startTrip = useCallback(async () => {
    if (QUEUE_ENABLED && driver?.dbId) {
      api.queue.updateStatus(driver.dbId, "departed").catch(() => {});
    }
    if (activeTrip?.dbId) {
      try {
        await api.trips.updateStatus(activeTrip.dbId, "active");
      } catch {
        // continue even if status update fails
      }
    }
    if (activeShiftId) {
      api.shifts.update(activeShiftId, { queueStatus: "departed" }).catch(() => {});
    }
    setActiveTrip((t) => {
      if (!t) return t;
      return { ...t, startedAt: new Date().toISOString() };
    });
    setQueue({ status: "departed", position: 0, totalDrivers: 18, estimatedWaitMinutes: 0 });
  }, [driver, activeTrip, activeShiftId]);

  const arriveAtDestination = useCallback(async () => {
    if (activeTrip?.dbId) {
      try {
        await api.trips.updateStatus(activeTrip.dbId, "arrived");
      } catch {
        // continue even if API fails
      }
    }
  }, [activeTrip]);

  const endTrip = useCallback(async () => {
    if (activeTrip?.dbId) {
      try {
        await api.trips.updateStatus(activeTrip.dbId, "completed");
      } catch {}
    }
    // End the whole shift — driver must request a new shift from admin for the next cycle
    if (driver?.dbId) {
      api.queue.leave(driver.dbId).catch(() => {});
    }
    if (activeShiftId) {
      await api.shifts.end(activeShiftId).catch(() => {});
      setActiveShiftId(null);
      activeShiftIdRef.current = null;
      await AsyncStorage.removeItem(SHIFT_ID_KEY);
    }
    setActiveTrip(null);
    setQueue(DEFAULT_QUEUE);
  }, [driver, activeTrip, activeShiftId]);

  const endShift = useCallback(async () => {
    if (driver?.dbId) {
      api.queue.leave(driver.dbId).catch(() => {});
    }
    if (activeShiftId) {
      await api.shifts.end(activeShiftId).catch(() => {});
      setActiveShiftId(null);
      activeShiftIdRef.current = null;
      await AsyncStorage.removeItem(SHIFT_ID_KEY);
    }
    setActiveTrip(null);
    setQueue(DEFAULT_QUEUE);
    setShiftEndedExternally(false);
  }, [driver, activeShiftId]);

  const clearEndedShift = useCallback(() => {
    setShiftEndedExternally(false);
  }, []);

  const updateShift = useCallback((shift: ShiftPeriod) => {
    setDriver((d) => {
      if (!d) return d;
      const updated = { ...d, shift };
      AsyncStorage.setItem(DRIVER_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <DriverContext.Provider
      value={{
        driver,
        queue,
        activeTrip,
        activeShiftId,
        shiftEndedExternally,
        isLoading,
        login,
        signup,
        hydrateFromAuth,
        logout,
        joinQueue,
        leaveQueue,
        markArrived,
        selectTripForDeparture,
        startTrip,
        arriveAtDestination,
        endTrip,
        endShift,
        clearEndedShift,
        updateShift,
      }}
    >
      {children}
    </DriverContext.Provider>
  );
}

export function useDriver() {
  const ctx = useContext(DriverContext);
  if (!ctx) throw new Error("useDriver must be used inside DriverProvider");
  return ctx;
}

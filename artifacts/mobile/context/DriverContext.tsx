import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, type ApiDriver, type ApiTrip, type ApiUser } from "@/lib/api";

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
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<boolean>;
  signup: (data: Partial<DriverProfile> & { password: string }) => Promise<void>;
  hydrateFromAuth: (user: ApiUser, driverRecord: ApiDriver) => Promise<void>;
  logout: () => Promise<void>;
  joinQueue: () => void;
  leaveQueue: () => void;
  markArrived: () => void;
  selectTripForDeparture: (trip: ApiTrip) => void;
  startTrip: () => Promise<void>;
  arriveAtDestination: () => Promise<void>;
  endTrip: () => Promise<void>;
  endShift: () => Promise<void>;
  updateShift: (shift: ShiftPeriod) => void;
}

const DRIVER_STORAGE_KEY = "@muasla_driver";

const DEFAULT_QUEUE: QueueInfo = {
  status: "idle",
  position: 0,
  totalDrivers: 18,
  estimatedWaitMinutes: 0,
};

const DriverContext = createContext<DriverContextType | null>(null);

export function DriverProvider({ children }: { children: React.ReactNode }) {
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [queue, setQueue] = useState<QueueInfo>(DEFAULT_QUEUE);
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(DRIVER_STORAGE_KEY).then((raw) => {
      if (raw) {
        try { setDriver(JSON.parse(raw)); } catch { setDriver(null); }
      }
      setIsLoading(false);
    });
  }, []);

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
    setDriver(null);
    setQueue(DEFAULT_QUEUE);
    setActiveTrip(null);
  }, []);

  const joinQueue = useCallback(() => {
    if (driver?.dbId) {
      api.queue.join(driver.dbId, driver.station).then((res) => {
        setQueue({
          status: "in_queue",
          position: res.totalDrivers,
          totalDrivers: res.totalDrivers,
          estimatedWaitMinutes: res.totalDrivers * 3,
        });
      }).catch(() => {
        setQueue({ status: "in_queue", position: 5, totalDrivers: 18, estimatedWaitMinutes: 14 });
      });
    } else {
      setQueue({ status: "in_queue", position: 5, totalDrivers: 18, estimatedWaitMinutes: 14 });
    }
  }, [driver]);

  const leaveQueue = useCallback(() => {
    if (driver?.dbId) {
      api.queue.leave(driver.dbId).catch(() => {});
    }
    setQueue(DEFAULT_QUEUE);
  }, [driver]);

  const markArrived = useCallback(() => {
    if (driver?.dbId) {
      api.queue.updateStatus(driver.dbId, "loading").catch(() => {});
    }
    setQueue((q) => ({ ...q, status: "loading", position: 1, estimatedWaitMinutes: 2 }));
  }, [driver]);

  const selectTripForDeparture = useCallback((trip: ApiTrip) => {
    setActiveTrip({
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
    });
  }, []);

  const startTrip = useCallback(async () => {
    if (driver?.dbId) {
      api.queue.updateStatus(driver.dbId, "departed").catch(() => {});
    }
    if (activeTrip?.dbId) {
      try {
        await api.trips.updateStatus(activeTrip.dbId, "active");
      } catch {
        // continue even if status update fails
      }
    }
    setActiveTrip((t) => {
      if (!t) return t;
      return { ...t, startedAt: new Date().toISOString() };
    });
    setQueue({ status: "departed", position: 0, totalDrivers: 18, estimatedWaitMinutes: 0 });
  }, [driver, activeTrip]);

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
    setActiveTrip(null);
    // Keep the shift ACTIVE after a trip ends — driver stays in queue for next trip.
    // Only endShift() fully resets to idle.
    setQueue((q) => ({
      status: "in_queue",
      position: 1,
      totalDrivers: q.totalDrivers,
      estimatedWaitMinutes: 0,
    }));
  }, [activeTrip]);

  const endShift = useCallback(async () => {
    if (driver?.dbId) {
      api.queue.leave(driver.dbId).catch(() => {});
    }
    setActiveTrip(null);
    setQueue(DEFAULT_QUEUE);
  }, [driver]);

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

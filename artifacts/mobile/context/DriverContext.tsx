import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api, type ApiDriver, type ApiShift, type ApiTrip, type ApiUser } from "@/lib/api";

export type VehicleType = "microbus" | "car";
export type ShiftPeriod = "morning" | "afternoon" | "night";
export type ApprovalStatus = "pending" | "approved" | "rejected";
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
  isOnShift: boolean;
  activeTrip: ActiveTrip | null;
  activeShiftId: number | null;
  shiftEndedExternally: boolean;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<boolean>;
  signup: (data: Partial<DriverProfile> & { password: string }) => Promise<void>;
  hydrateFromAuth: (user: ApiUser, driverRecord: ApiDriver) => Promise<void>;
  logout: () => Promise<void>;
  startShift: (routeId?: number) => Promise<void>;
  confirmTripReadiness: (tripId: number) => Promise<void>;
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

export function DriverProvider({ children }: { children: React.ReactNode }) {
  const [driver, setDriver] = useState<DriverProfile | null>(null);
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(null);
  const [activeShiftId, setActiveShiftId] = useState<number | null>(null);
  const [shiftEndedExternally, setShiftEndedExternally] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const driverRef = useRef<DriverProfile | null>(null);
  const activeShiftIdRef = useRef<number | null>(null);

  const isOnShift = activeShiftId !== null && !shiftEndedExternally;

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
        // 404 means shift is no longer active — ended externally
        setShiftEndedExternally(true);
        setActiveShiftId(null);
        activeShiftIdRef.current = null;
        setActiveTrip(null);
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
    setActiveTrip(null);
    setActiveShiftId(null);
  }, []);

  const startShift = useCallback(async (routeId?: number) => {
    if (!driver?.dbId) return;
    try {
      const { shift } = await api.shifts.create({
        driverId: driver.dbId,
        station: driver.station,
        shiftPeriod: driver.shift,
        routeId,
      });
      setActiveShiftId(shift.id);
      activeShiftIdRef.current = shift.id;
      await AsyncStorage.setItem(SHIFT_ID_KEY, String(shift.id));
    } catch (err) {
      console.error("Failed to start shift:", err);
      throw err;
    }
  }, [driver]);

  const confirmTripReadiness = useCallback(async (tripId: number) => {
    await api.trips.confirmDriverReadiness(tripId);
  }, []);

  const selectTripForDeparture = useCallback((trip: ApiTrip) => {
    const at = tripFromApiTrip(trip);
    setActiveTrip(at);
    if (activeShiftId) {
      api.shifts.update(activeShiftId, { activeTripId: trip.id }).catch(() => {});
    }
  }, [activeShiftId]);

  const startTrip = useCallback(async () => {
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
  }, [activeTrip, activeShiftId]);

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
    if (activeShiftId) {
      await api.shifts.end(activeShiftId).catch(() => {});
      setActiveShiftId(null);
      activeShiftIdRef.current = null;
      await AsyncStorage.removeItem(SHIFT_ID_KEY);
    }
    setActiveTrip(null);
  }, [activeTrip, activeShiftId]);

  const endShift = useCallback(async () => {
    if (activeShiftId) {
      await api.shifts.end(activeShiftId).catch(() => {});
      setActiveShiftId(null);
      activeShiftIdRef.current = null;
      await AsyncStorage.removeItem(SHIFT_ID_KEY);
    }
    setActiveTrip(null);
    setShiftEndedExternally(false);
  }, [activeShiftId]);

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
        isOnShift,
        activeTrip,
        activeShiftId,
        shiftEndedExternally,
        isLoading,
        login,
        signup,
        hydrateFromAuth,
        logout,
        startShift,
        confirmTripReadiness,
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

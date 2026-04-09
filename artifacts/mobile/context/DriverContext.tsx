import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type VehicleType = "microbus" | "car";
export type ShiftPeriod = "morning" | "afternoon" | "night";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type QueueStatus = "idle" | "in_queue" | "loading" | "departed";
export type TripStatus = "none" | "pre_departure" | "active" | "completed";

export interface DriverProfile {
  id: string;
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
  route: string;
  from: string;
  to: string;
  departureTime: string;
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
  logout: () => Promise<void>;
  joinQueue: () => void;
  leaveQueue: () => void;
  markArrived: () => void;
  startTrip: () => void;
  endTrip: () => void;
  updateShift: (shift: ShiftPeriod) => void;
}

const DRIVER_STORAGE_KEY = "@muasla_driver";

const DEFAULT_QUEUE: QueueInfo = {
  status: "idle",
  position: 0,
  totalDrivers: 18,
  estimatedWaitMinutes: 0,
};

const MOCK_DRIVER: DriverProfile = {
  id: "driver_001",
  name: "Ahmed Mansour",
  phone: "+20 10 2345 6789",
  email: "a.mansour@moasla.com",
  country: "Egypt",
  station: "Ramses Square Central",
  vehicleType: "microbus",
  vehicleNumber: "#4421",
  shift: "morning",
  approvalStatus: "approved",
  rating: 4.9,
  totalTrips: 1240,
  joinedAt: "2023-01-15",
};

const MOCK_ACTIVE_TRIP: ActiveTrip = {
  id: "trip_live_001",
  route: "Cairo — Alexandria Express",
  from: "Ramses Square Central",
  to: "Alexandria Sidi Gaber",
  departureTime: "10:30 AM",
  totalSeats: 14,
  bookedSeats: 9,
  earnings: 0,
  startedAt: null,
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
        try {
          setDriver(JSON.parse(raw));
        } catch {
          setDriver(null);
        }
      }
      setIsLoading(false);
    });
  }, []);

  const login = useCallback(async (phone: string, _password: string): Promise<boolean> => {
    if (!phone.trim()) return false;
    const profile = { ...MOCK_DRIVER, phone };
    await AsyncStorage.setItem(DRIVER_STORAGE_KEY, JSON.stringify(profile));
    setDriver(profile);
    setActiveTrip({ ...MOCK_ACTIVE_TRIP });
    return true;
  }, []);

  const signup = useCallback(async (data: Partial<DriverProfile> & { password: string }) => {
    const profile: DriverProfile = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
      name: data.name ?? "",
      phone: data.phone ?? "",
      email: data.email ?? "",
      country: data.country ?? "Egypt",
      station: data.station ?? "Ramses Square Central",
      vehicleType: data.vehicleType ?? "microbus",
      vehicleNumber: "#" + Math.floor(1000 + Math.random() * 8999),
      shift: data.shift ?? "morning",
      approvalStatus: "pending",
      rating: 0,
      totalTrips: 0,
      joinedAt: new Date().toISOString().split("T")[0],
    };
    await AsyncStorage.setItem(DRIVER_STORAGE_KEY, JSON.stringify(profile));
    setDriver(profile);
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(DRIVER_STORAGE_KEY);
    setDriver(null);
    setQueue(DEFAULT_QUEUE);
    setActiveTrip(null);
  }, []);

  const joinQueue = useCallback(() => {
    setQueue({ status: "in_queue", position: 5, totalDrivers: 18, estimatedWaitMinutes: 14 });
  }, []);

  const leaveQueue = useCallback(() => {
    setQueue(DEFAULT_QUEUE);
  }, []);

  const markArrived = useCallback(() => {
    setQueue((q) => ({ ...q, status: "loading", position: 1, estimatedWaitMinutes: 2 }));
  }, []);

  const startTrip = useCallback(() => {
    setActiveTrip((t) => t ? { ...t, startedAt: new Date().toISOString() } : t);
    setQueue({ status: "departed", position: 0, totalDrivers: 18, estimatedWaitMinutes: 0 });
  }, []);

  const endTrip = useCallback(() => {
    setActiveTrip(null);
    setQueue(DEFAULT_QUEUE);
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
        isLoading,
        login,
        signup,
        logout,
        joinQueue,
        leaveQueue,
        markArrived,
        startTrip,
        endTrip,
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

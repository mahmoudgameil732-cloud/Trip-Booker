import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface Trip {
  id: string;
  from: string;
  to: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  operator: string;
  busType: string;
  seatsAvailable: number;
  amenities: string[];
  rating: number;
  date: string;
  // fields from real API
  vehicleLabel?: string | null;
  shiftPeriod?: string | null;
  direction?: string | null;
  loadingMinutes?: number;
  durationMinutes?: number;
  driverName?: string | null;
  vehicleNumber?: string | null;
}

export interface Booking {
  id: string;
  bookingRef: string;
  trip: Trip;
  seats: string[];
  passengers: number;
  totalPrice: number;
  paymentMethod: string;
  status: "active" | "upcoming" | "completed" | "cancelled";
  bookedAt: string;
  passengerName: string;
  passengerPhone: string;
}

interface BookingContextType {
  bookings: Booking[];
  addBooking: (booking: Booking) => Promise<void>;
  cancelBooking: (id: string) => Promise<void>;
  getBooking: (id: string) => Booking | undefined;
}

const BookingContext = createContext<BookingContextType | null>(null);
const BOOKINGS_KEY = "@muasla_bookings";

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(BOOKINGS_KEY).then((val) => {
      if (val) setBookings(JSON.parse(val));
    });
  }, []);

  const save = async (data: Booking[]) => {
    await AsyncStorage.setItem(BOOKINGS_KEY, JSON.stringify(data));
    setBookings(data);
  };

  const addBooking = async (booking: Booking) => {
    const updated = [booking, ...bookings];
    await save(updated);
  };

  const cancelBooking = async (id: string) => {
    const updated = bookings.map((b) =>
      b.id === id ? { ...b, status: "cancelled" as const } : b
    );
    await save(updated);
  };

  const getBooking = (id: string) => bookings.find((b) => b.id === id);

  return (
    <BookingContext.Provider value={{ bookings, addBooking, cancelBooking, getBooking }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error("useBookings must be used within BookingProvider");
  return ctx;
}

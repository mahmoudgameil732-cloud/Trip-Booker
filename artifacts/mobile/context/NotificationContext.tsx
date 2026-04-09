import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: "booking" | "promo" | "trip" | "system";
  read: boolean;
  createdAt: string;
}

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  addNotification: (n: Omit<AppNotification, "id" | "createdAt">) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | null>(null);
const NOTIF_KEY = "@muasla_notifications";

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n1",
    title: "Trip Tomorrow!",
    message: "Your Cairo → Alexandria trip departs at 08:00 AM. Don't forget your ticket.",
    type: "trip",
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "n2",
    title: "20% Off Weekend Trips",
    message: "Book any trip this weekend and save 20%. Use code WEEKEND20.",
    type: "promo",
    read: false,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: "n3",
    title: "Booking Confirmed",
    message: "Your booking #MUA-2024-001 has been confirmed. Have a great trip!",
    type: "booking",
    read: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(NOTIF_KEY).then((val) => {
      if (val) setNotifications(JSON.parse(val));
      else {
        setNotifications(DEFAULT_NOTIFICATIONS);
        AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
      }
    });
  }, []);

  const save = async (data: AppNotification[]) => {
    await AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(data));
    setNotifications(data);
  };

  const markRead = async (id: string) => {
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    await save(updated);
  };

  const markAllRead = async () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    await save(updated);
  };

  const addNotification = async (n: Omit<AppNotification, "id" | "createdAt">) => {
    const newN: AppNotification = {
      ...n,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
      createdAt: new Date().toISOString(),
    };
    const updated = [newN, ...notifications];
    await save(updated);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{ notifications, unreadCount, markRead, markAllRead, addNotification }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationProvider");
  return ctx;
}

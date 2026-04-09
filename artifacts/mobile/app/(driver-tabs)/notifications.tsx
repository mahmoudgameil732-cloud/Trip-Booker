import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

type NotifType = "queue" | "booking" | "payment" | "system" | "approval";

interface DriverNotification {
  id: string;
  type: NotifType;
  title: string;
  titleAr: string;
  body: string;
  time: string;
  read: boolean;
  priority: boolean;
}

const NOTIFICATIONS: DriverNotification[] = [
  {
    id: "1",
    type: "queue",
    title: "Queue Update",
    titleAr: "تحديث الدور",
    body: "Your turn in 5 mins at Station 4. الدور بعد ٥ دقائق في المحطة ٤.",
    time: "2 min ago",
    read: false,
    priority: true,
  },
  {
    id: "2",
    type: "booking",
    title: "New Rider Booked",
    titleAr: "تم حجز مقعد جديد",
    body: "Seat #12 just reserved by Nadia F. on Cairo — Alexandria route.",
    time: "8 min ago",
    read: false,
    priority: false,
  },
  {
    id: "3",
    type: "booking",
    title: "Booking Cancelled",
    titleAr: "تم إلغاء الحجز",
    body: "Seat #4 was cancelled by Omar S. The seat is now available.",
    time: "22 min ago",
    read: false,
    priority: false,
  },
  {
    id: "4",
    type: "payment",
    title: "Earnings Update",
    titleAr: "تحديث الأرباح",
    body: "Shift earnings for today: EGP 720 processed successfully. تمت معالجة أرباح اليوم بنجاح.",
    time: "1h ago",
    read: true,
    priority: false,
  },
  {
    id: "5",
    type: "approval",
    title: "Shift Approved",
    titleAr: "تم قبول الشيفت",
    body: "Your morning shift for today has been approved. You're cleared to start.",
    time: "2h ago",
    read: true,
    priority: false,
  },
  {
    id: "6",
    type: "system",
    title: "Vehicle Maintenance",
    titleAr: "صيانة المركبة",
    body: "Scheduled maintenance for Vehicle #4421 in 2 days. Please plan accordingly.",
    time: "3h ago",
    read: true,
    priority: false,
  },
  {
    id: "7",
    type: "booking",
    title: "Trip Reminder",
    titleAr: "تذكير بالرحلة",
    body: "Your Cairo — Alexandria trip departs in 30 minutes. Confirm passenger count.",
    time: "Yesterday",
    read: true,
    priority: false,
  },
];

const TYPE_COLORS: Record<NotifType, string> = {
  queue: "#003178",
  booking: "#4f5e82",
  payment: "#602100",
  system: "#434652",
  approval: "#166534",
};

const TYPE_ICONS: Record<NotifType, "list" | "bookmark" | "dollar-sign" | "settings" | "check-circle"> = {
  queue: "list",
  booking: "bookmark",
  payment: "dollar-sign",
  system: "settings",
  approval: "check-circle",
};

export default function DriverNotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [notifs, setNotifs] = useState(NOTIFICATIONS);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  const unread = notifs.filter((n) => !n.read).length;

  function markAllRead() {
    setNotifs((n) => n.map((item) => ({ ...item, read: true })));
  }

  function markRead(id: string) {
    setNotifs((n) => n.map((item) => (item.id === id ? { ...item, read: true } : item)));
  }

  const priority = notifs.filter((n) => n.priority);
  const rest = notifs.filter((n) => !n.priority);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Notifications</Text>
          <Text style={[styles.pageSub, { color: colors.mutedForeground }]}>
            Manage your queue and trip alerts in real-time.
          </Text>
        </View>
        {unread > 0 && (
          <Pressable
            onPress={markAllRead}
            style={({ pressed }) => [styles.markReadBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={[styles.markReadText, { color: colors.primary }]}>Mark all read</Text>
          </Pressable>
        )}
      </View>

      {/* Priority alerts */}
      {priority.map((notif) => (
        <Pressable key={notif.id} onPress={() => markRead(notif.id)}>
          <View style={[styles.priorityCard, { backgroundColor: colors.primary }]}>
            <View style={styles.priorityTop}>
              <View style={[styles.priorityBadge, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                <Text style={styles.priorityBadgeText}>Immediate</Text>
              </View>
              <Text style={styles.priorityTime}>{notif.time}</Text>
            </View>
            <Text style={styles.priorityTitle}>{notif.title} | {notif.titleAr}</Text>
            <Text style={styles.priorityBody}>{notif.body}</Text>
            <View style={styles.priorityActions}>
              <Pressable style={styles.priorityActionBtn}>
                <Text style={[styles.priorityActionText, { color: colors.primary }]}>Confirm Status</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      ))}

      {/* Regular notifications */}
      {rest.map((notif) => (
        <Pressable
          key={notif.id}
          onPress={() => markRead(notif.id)}
          style={({ pressed }) => [
            styles.notifCard,
            {
              backgroundColor: notif.read ? colors.surfaceContainerLowest : "#eef2ff",
              borderLeftColor: notif.read ? "transparent" : colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.notifIconWrap,
              { backgroundColor: `${TYPE_COLORS[notif.type]}18` },
            ]}
          >
            <Feather
              name={TYPE_ICONS[notif.type]}
              size={18}
              color={TYPE_COLORS[notif.type]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.notifTitleRow}>
              <Text style={[styles.notifTitle, { color: colors.foreground }]} numberOfLines={1}>
                {notif.title} | {notif.titleAr}
              </Text>
              <Text style={[styles.notifTime, { color: colors.mutedForeground }]}>{notif.time}</Text>
            </View>
            <Text style={[styles.notifBody, { color: colors.onSurfaceVariant }]} numberOfLines={2}>
              {notif.body}
            </Text>
          </View>
          {!notif.read && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
        </Pressable>
      ))}

      {notifs.length === 0 && (
        <View style={styles.empty}>
          <Feather name="bell-off" size={40} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No notifications yet</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 24,
    gap: 12,
  },
  pageTitle: { fontSize: 28, fontWeight: "800" },
  pageSub: { fontSize: 14, fontWeight: "500", marginTop: 4, lineHeight: 18 },
  markReadBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  markReadText: { fontSize: 12, fontWeight: "700" },
  priorityCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    gap: 10,
    overflow: "hidden",
  },
  priorityTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  priorityBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  priorityBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  priorityTime: { color: "rgba(255,255,255,0.75)", fontSize: 12, fontWeight: "500" },
  priorityTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  priorityBody: { color: "rgba(255,255,255,0.88)", fontSize: 14, fontWeight: "500", lineHeight: 20 },
  priorityActions: { flexDirection: "row", gap: 10 },
  priorityActionBtn: { backgroundColor: "#fff", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  priorityActionText: { fontSize: 13, fontWeight: "700" },
  notifCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderLeftWidth: 3,
    marginBottom: 10,
  },
  notifIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  notifTitleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 4 },
  notifTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
  notifTime: { fontSize: 11, fontWeight: "500" },
  notifBody: { fontSize: 13, fontWeight: "400", lineHeight: 18 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  empty: { alignItems: "center", paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 16, fontWeight: "500" },
});

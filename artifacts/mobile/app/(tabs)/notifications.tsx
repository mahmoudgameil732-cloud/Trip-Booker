import { Feather, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppNotification, useNotifications } from "@/context/NotificationContext";
import { useColors } from "@/hooks/useColors";

const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 0;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function NotificationIcon({ type, colors }: { type: AppNotification["type"]; colors: any }) {
  if (type === "booking")
    return <Feather name="check-circle" size={20} color={colors.success} />;
  if (type === "promo")
    return <MaterialIcons name="local-offer" size={20} color={colors.warning} />;
  if (type === "trip")
    return <MaterialIcons name="directions-bus" size={20} color={colors.primary} />;
  return <Feather name="info" size={20} color={colors.mutedForeground} />;
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { notifications, markRead, markAllRead, unreadCount } = useNotifications();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = TAB_BAR_HEIGHT + (Platform.OS === "web" ? 0 : insets.bottom || 34);

  const handleMarkAll = async () => {
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await markAllRead();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad,
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.primary }]}>Notifications</Text>
          {unreadCount > 0 && (
            <Pressable onPress={handleMarkAll}>
              <Text style={[styles.markAll, { color: colors.primary }]}>
                Mark all read
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {notifications.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="bell-off" size={48} color={colors.border} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Notifications</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            You're all caught up!
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad + 16 }]}
          showsVerticalScrollIndicator={false}
        >
          {notifications.map((n) => (
            <Pressable
              key={n.id}
              onPress={() => markRead(n.id)}
              style={({ pressed }) => [
                styles.notifCard,
                {
                  backgroundColor: n.read ? colors.card : colors.surfaceContainerLow,
                  borderColor: n.read ? colors.border : colors.primaryContainer + "30",
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBg,
                  {
                    backgroundColor:
                      n.type === "booking"
                        ? colors.successContainer
                        : n.type === "promo"
                        ? colors.warningContainer
                        : colors.secondaryContainer,
                  },
                ]}
              >
                <NotificationIcon type={n.type} colors={colors} />
              </View>

              <View style={styles.notifBody}>
                <View style={styles.notifHeader}>
                  <Text style={[styles.notifTitle, { color: colors.foreground }]}>
                    {n.title}
                  </Text>
                  {!n.read && (
                    <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                  )}
                </View>
                <Text
                  style={[styles.notifMessage, { color: colors.mutedForeground }]}
                  numberOfLines={2}
                >
                  {n.message}
                </Text>
                <Text style={[styles.notifTime, { color: colors.mutedForeground }]}>
                  {timeAgo(n.createdAt)}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  markAll: {
    fontSize: 14,
    fontWeight: "600",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  list: {
    padding: 16,
    gap: 10,
  },
  notifCard: {
    flexDirection: "row",
    padding: 14,
    borderRadius: 16,
    gap: 12,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  iconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  notifBody: {
    flex: 1,
    gap: 4,
  },
  notifHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  notifMessage: {
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },
  notifTime: {
    fontSize: 11,
    fontWeight: "600",
  },
});

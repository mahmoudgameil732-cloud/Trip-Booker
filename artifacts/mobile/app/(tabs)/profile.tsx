import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useDriver } from "@/context/DriverContext";
import { useBookings } from "@/context/BookingContext";
import { useColors } from "@/hooks/useColors";
import type { AppColors } from "@/types/colors";

const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 0;

type FeatherIconName = ComponentProps<typeof Feather>["name"];

function MenuItem({
  icon,
  label,
  subtitle,
  onPress,
  danger,
  colors,
}: {
  icon: FeatherIconName;
  label: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
  colors: AppColors;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuItem,
        { backgroundColor: colors.card, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View
        style={[
          styles.menuIcon,
          { backgroundColor: danger ? "#ffdad6" : colors.surfaceContainerLow },
        ]}
      >
        <Feather
          name={icon}
          size={18}
          color={danger ? colors.destructive : colors.primary}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, { color: danger ? colors.destructive : colors.foreground }]}>
          {label}
        </Text>
        {subtitle && (
          <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>{subtitle}</Text>
        )}
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, updateRole } = useAuth();
  const { hydrateFromAuth } = useDriver();
  const { bookings } = useBookings();
  const [switchingRole, setSwitchingRole] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = TAB_BAR_HEIGHT + (Platform.OS === "web" ? 0 : insets.bottom || 34);

  const completedCount = bookings.filter((b) => b.status === "completed").length;
  const upcomingCount = bookings.filter((b) => b.status === "upcoming").length;

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  const handleLogout = () => {
    if (Platform.OS === "web") {
      logout();
      router.replace("/login");
      return;
    }
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const handleSwitchToDriver = async () => {
    setSwitchingRole(true);
    try {
      const { user: apiUser, driver } = await updateRole("driver");
      if (driver) await hydrateFromAuth(apiUser, driver);
      // AuthGate will automatically redirect to "/driver" once role changes
    } catch {
      Alert.alert("Error", "Could not switch to Driver. Please try again.");
      setSwitchingRole(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad,
            backgroundColor: colors.primary,
          },
        ]}
      >
        <View style={styles.avatarArea}>
          <View style={[styles.avatar, { backgroundColor: "rgba(255,255,255,0.25)" }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{user?.name ?? "Guest"}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ""}</Text>
          <Text style={styles.userPhone}>{user?.phone ?? ""}</Text>
        </View>

        {/* Stats */}
        <View style={[styles.statsRow, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{upcomingCount}</Text>
            <Text style={styles.statLabel}>Upcoming</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{completedCount}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{bookings.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Account Section */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Account</Text>
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <MenuItem
            icon="user"
            label="Edit Profile"
            subtitle="Update your name, email and phone"
            onPress={() => {}}
            colors={colors}
          />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <MenuItem
            icon="shield"
            label="Security"
            subtitle="Password & authentication"
            onPress={() => {}}
            colors={colors}
          />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <MenuItem
            icon="bell"
            label="Notifications"
            subtitle="Push alerts and emails"
            onPress={() => router.push("/notifications")}
            colors={colors}
          />
        </View>

        {/* Switch Role Section */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Role</Text>
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable
            onPress={handleSwitchToDriver}
            disabled={switchingRole}
            style={({ pressed }) => [
              styles.menuItem,
              { backgroundColor: colors.card, opacity: pressed || switchingRole ? 0.7 : 1 },
            ]}
          >
            <View style={[styles.menuIcon, { backgroundColor: "#e8f0fe" }]}>
              {switchingRole ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Feather name="truck" size={18} color={colors.primary} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuLabel, { color: colors.foreground }]}>
                {switchingRole ? "Switching to Driver..." : "Switch to Driver"}
              </Text>
              <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>
                Access your driver dashboard
              </Text>
            </View>
            {!switchingRole && <Feather name="chevron-right" size={18} color={colors.mutedForeground} />}
          </Pressable>
        </View>

        {/* Support Section */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Support</Text>
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <MenuItem
            icon="help-circle"
            label="Help Center"
            onPress={() => {}}
            colors={colors}
          />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <MenuItem
            icon="message-circle"
            label="Contact Us"
            onPress={() => {}}
            colors={colors}
          />
          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <MenuItem
            icon="star"
            label="Rate the App"
            onPress={() => {}}
            colors={colors}
          />
        </View>

        {/* Danger Zone */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <MenuItem
            icon="log-out"
            label="Sign Out"
            onPress={handleLogout}
            danger
            colors={colors}
          />
        </View>

        <Text style={[styles.version, { color: colors.mutedForeground }]}>
          Muasla · مواصلة v1.0.0
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  avatarArea: {
    alignItems: "center",
    paddingTop: 16,
    marginBottom: 20,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.4)",
  },
  avatarText: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "800",
  },
  userName: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 4,
  },
  userEmail: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontWeight: "500",
  },
  userPhone: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    borderRadius: 16,
    padding: 16,
    marginBottom: 4,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
  },
  statLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 11,
    fontWeight: "600",
  },
  statDivider: {
    width: 1,
    height: "100%",
  },
  content: {
    padding: 16,
    gap: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
    paddingLeft: 4,
    marginTop: 8,
    marginBottom: 4,
  },
  section: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    marginBottom: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  menuSub: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 1,
  },
  sep: {
    height: 1,
    marginLeft: 66,
  },
  version: {
    textAlign: "center",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 16,
  },
});

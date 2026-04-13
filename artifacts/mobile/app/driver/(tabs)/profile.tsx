import { Feather } from "@expo/vector-icons";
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
import { useColors } from "@/hooks/useColors";

const SHIFT_LABELS: Record<string, string> = {
  morning: "Morning (صباحي) · 06:00–14:00",
  afternoon: "Afternoon (ظهر) · 14:00–22:00",
  night: "Night (ليل) · 22:00–06:00",
};

export default function DriverProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, logout: driverLogout } = useDriver();
  const { logout: authLogout, updateRole } = useAuth();
  const [switchingRole, setSwitchingRole] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  async function handleLogout() {
    if (Platform.OS === "web") {
      setLoggingOut(true);
      try {
        await driverLogout();
        await authLogout();
        router.replace("/login");
      } finally {
        setLoggingOut(false);
      }
      return;
    }
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          setLoggingOut(true);
          try {
            await driverLogout();
            await authLogout();
            router.replace("/login");
          } finally {
            setLoggingOut(false);
          }
        },
      },
    ]);
  }

  async function handleSwitchToRider() {
    setSwitchingRole(true);
    try {
      await updateRole("rider");
      // AuthGate will automatically redirect to "/" once role changes
    } catch {
      Alert.alert("Error", "Could not switch to Rider. Please try again.");
      setSwitchingRole(false);
    }
  }

  const initials = driver?.name
    ? driver.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : "DV";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Hero */}
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <View style={styles.heroTop}>
          <View style={[styles.avatar, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroName}>{driver?.name ?? "Driver"}</Text>
            <Text style={styles.heroSub}>
              {driver?.vehicleType === "microbus" ? "Microbus" : "Car"} Driver · {driver?.vehicleNumber}
            </Text>
            <View style={styles.heroBadges}>
              <View style={[styles.heroBadge, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                <Text style={styles.heroBadgeText}>Active Shift</Text>
              </View>
              <View style={[styles.heroBadge, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                <Feather name="star" size={11} color="#fbbf24" />
                <Text style={styles.heroBadgeText}>{driver?.rating?.toFixed(1) ?? "—"} Rating</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Stats row */}
        <View style={styles.heroStats}>
          {[
            { label: "Total Trips", value: driver?.totalTrips?.toLocaleString() ?? "0" },
            { label: "Since", value: driver?.joinedAt?.split("-")[0] ?? "—" },
            { label: "Country", value: driver?.country ?? "—" },
          ].map((s, i) => (
            <View key={s.label} style={[styles.heroStat, i < 2 && { borderRightWidth: 1, borderRightColor: "rgba(255,255,255,0.2)" }]}>
              <Text style={styles.heroStatVal}>{s.value}</Text>
              <Text style={styles.heroStatLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Contact Info */}
      <View style={[styles.section, { backgroundColor: colors.surfaceContainerLowest }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>Contact Information</Text>
        {[
          { icon: "phone" as const, label: "Phone Number", value: driver?.phone ?? "—" },
          { icon: "mail" as const, label: "Email Address", value: driver?.email || "Not provided" },
        ].map((item) => (
          <View key={item.label} style={[styles.infoRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.infoIcon, { backgroundColor: "#e8f0fe" }]}>
              <Feather name={item.icon} size={16} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{item.value}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Assignment Details */}
      <View style={[styles.section, { backgroundColor: colors.surfaceContainerLowest }]}>
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>Assignment Details</Text>
        {[
          { icon: "truck" as const, label: "Vehicle Type", value: driver?.vehicleType === "microbus" ? `Microbus ${driver.vehicleNumber}` : `Car ${driver?.vehicleNumber}` },
          { icon: "map-pin" as const, label: "Base Station", value: driver?.station ?? "—" },
          { icon: "clock" as const, label: "Shift", value: SHIFT_LABELS[driver?.shift ?? "morning"] },
        ].map((item) => (
          <View key={item.label} style={[styles.infoRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.infoIcon, { backgroundColor: "#e8f0fe" }]}>
              <Feather name={item.icon} size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{item.value}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Actions Menu */}
      <View style={styles.menuList}>
        {[
          { icon: "clock" as const, label: "Change Shift", sub: "Update your working hours", route: "/driver/shift" as const },
          { icon: "bar-chart-2" as const, label: "Earnings Report", sub: "View your daily earnings", route: "/driver/end-trip" as const },
          { icon: "settings" as const, label: "Preferences", sub: "Language, notifications & more", route: "/driver/shift" as const },
          { icon: "shield" as const, label: "Safety & Support", sub: "Emergency contacts & help", route: "/driver/shift" as const },
        ].map((item) => (
          <Pressable
            key={item.label}
            onPress={() => router.push(item.route)}
            style={({ pressed }) => [
              styles.menuItem,
              { backgroundColor: colors.surfaceContainerLowest, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <View style={[styles.menuIcon, { backgroundColor: "#e8f0fe" }]}>
              <Feather name={item.icon} size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
              <Text style={[styles.menuSub, { color: colors.mutedForeground }]}>{item.sub}</Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
          </Pressable>
        ))}
      </View>

      {/* Switch Role */}
      <View style={[styles.roleSection, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.border }]}>
        <Text style={[styles.roleSectionTitle, { color: colors.mutedForeground }]}>Switch Role</Text>
        <Pressable
          onPress={handleSwitchToRider}
          disabled={switchingRole}
          style={({ pressed }) => [
            styles.switchBtn,
            { backgroundColor: colors.secondaryContainer, opacity: pressed || switchingRole ? 0.7 : 1 },
          ]}
        >
          {switchingRole ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Feather name="user" size={16} color={colors.primary} />
          )}
          <Text style={[styles.switchBtnText, { color: colors.primary }]}>
            {switchingRole ? "Switching..." : "Switch to Rider"}
          </Text>
        </Pressable>
        <Text style={[styles.switchNote, { color: colors.mutedForeground }]}>
          Your driver account and data will be preserved.
        </Text>
      </View>

      {/* Logout */}
      <Pressable
        onPress={handleLogout}
        disabled={loggingOut}
        style={({ pressed }) => [
          styles.logoutBtn,
          { borderColor: colors.destructive, opacity: pressed || loggingOut ? 0.7 : 1 },
        ]}
      >
        {loggingOut ? (
          <ActivityIndicator size="small" color={colors.destructive} />
        ) : (
          <Feather name="log-out" size={16} color={colors.destructive} />
        )}
        <Text style={[styles.logoutText, { color: colors.destructive }]}>
          {loggingOut ? "Signing out..." : "Sign Out"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: 24, marginBottom: 16 },
  heroTop: { flexDirection: "row", alignItems: "flex-start", gap: 16, marginBottom: 20 },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 28, fontWeight: "800" },
  heroInfo: { flex: 1, gap: 4 },
  heroName: { color: "#fff", fontSize: 22, fontWeight: "800" },
  heroSub: { color: "rgba(255,255,255,0.75)", fontSize: 14, fontWeight: "500" },
  heroBadges: { flexDirection: "row", gap: 8, marginTop: 4 },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  heroBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  heroStats: { flexDirection: "row" },
  heroStat: { flex: 1, alignItems: "center", paddingVertical: 4 },
  heroStatVal: { color: "#fff", fontSize: 18, fontWeight: "800" },
  heroStatLabel: { color: "rgba(255,255,255,0.7)", fontSize: 11, fontWeight: "500", marginTop: 2 },
  section: { borderRadius: 16, padding: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  infoIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  infoLabel: { fontSize: 11, fontWeight: "600" },
  infoValue: { fontSize: 14, fontWeight: "700", marginTop: 2 },
  menuList: { gap: 8, marginBottom: 16 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 16,
  },
  menuIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  menuLabel: { fontSize: 15, fontWeight: "700" },
  menuSub: { fontSize: 12, fontWeight: "400", marginTop: 2 },
  roleSection: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    gap: 10,
  },
  roleSectionTitle: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  switchBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    borderRadius: 14,
  },
  switchBtnText: { fontSize: 15, fontWeight: "700" },
  switchNote: { fontSize: 12, fontWeight: "400", textAlign: "center" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 10,
  },
  logoutText: { fontSize: 15, fontWeight: "700" },
});

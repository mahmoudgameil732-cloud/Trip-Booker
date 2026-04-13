import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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

const STEPS = [
  {
    id: 1,
    label: "Documents Submitted",
    sub: "License, Identity, and Vehicle insurance received.",
    status: "done" as const,
    icon: "check-circle" as const,
  },
  {
    id: 2,
    label: "Background Check",
    sub: "Our team is manually reviewing your safety records.",
    status: "active" as const,
    icon: "search" as const,
  },
  {
    id: 3,
    label: "Platform Access",
    sub: "Final step: Activation of your driver dashboard.",
    status: "pending" as const,
    icon: "unlock" as const,
  },
];

export default function DriverWaitingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, logout: driverLogout } = useDriver();
  const { logout: authLogout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await driverLogout();
      await authLogout();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.scroll,
        { paddingTop: topPad + 16, paddingBottom: bottomPad + 32 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Card */}
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <View style={[styles.badge, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
          <Feather name="shield" size={12} color="rgba(255,255,255,0.9)" />
          <Text style={styles.badgeText}>Application Status</Text>
        </View>
        <Text style={styles.heroTitle}>Your account is{"\n"}under review</Text>
        <Text style={styles.heroSub}>
          {driver?.name ? `${driver.name}, we` : "We"}'re currently verifying your documents to ensure the highest
          safety standards. This usually takes 24–48 hours.
        </Text>

        {/* Pulse indicator */}
        <View style={styles.pulseRow}>
          <View style={styles.pulseDot} />
          <Text style={styles.pulseText}>In Progress · تحت المراجعة</Text>
        </View>
      </View>

      {/* Timeline */}
      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.cardHeader}>
          <Feather name="activity" size={18} color={colors.primary} />
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Verification Timeline</Text>
        </View>
        {STEPS.map((step, idx) => (
          <View key={step.id} style={styles.stepRow}>
            <View style={styles.stepLeft}>
              <View
                style={[
                  styles.stepIcon,
                  step.status === "done" && { backgroundColor: colors.primary },
                  step.status === "active" && { backgroundColor: "#e8f0fe", borderWidth: 2, borderColor: colors.primary },
                  step.status === "pending" && { backgroundColor: colors.surfaceContainerHigh },
                ]}
              >
                <Feather
                  name={step.icon}
                  size={16}
                  color={
                    step.status === "done"
                      ? "#fff"
                      : step.status === "active"
                      ? colors.primary
                      : colors.mutedForeground
                  }
                />
              </View>
              {idx < STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    { backgroundColor: step.status === "done" ? colors.primary : colors.border },
                  ]}
                />
              )}
            </View>
            <View style={styles.stepContent}>
              <Text
                style={[
                  styles.stepLabel,
                  { color: step.status === "pending" ? colors.mutedForeground : colors.foreground },
                ]}
              >
                {step.label}
              </Text>
              <Text style={[styles.stepSub, { color: colors.mutedForeground }]}>{step.sub}</Text>
              {step.status === "active" && (
                <View style={[styles.activePill, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
                  <View style={[styles.activeDot, { backgroundColor: colors.primary }]} />
                  <Text style={[styles.activePillText, { color: colors.primary }]}>In Progress</Text>
                </View>
              )}
            </View>
          </View>
        ))}
      </View>

      {/* Vehicle Info */}
      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLow }]}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Your Application</Text>
        {[
          { icon: "user" as const, label: "Name", value: driver?.name ?? "—" },
          { icon: "phone" as const, label: "Phone", value: driver?.phone ?? "—" },
          { icon: "truck" as const, label: "Vehicle", value: driver?.vehicleType === "microbus" ? "Microbus" : "Car" },
          { icon: "map-pin" as const, label: "Station", value: driver?.station ?? "—" },
        ].map((item) => (
          <View key={item.label} style={[styles.infoRow, { borderBottomColor: colors.border }]}>
            <View style={[styles.infoIcon, { backgroundColor: "#e8f0fe" }]}>
              <Feather name={item.icon} size={14} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
              <Text style={[styles.infoValue, { color: colors.foreground }]}>{item.value}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Info Note */}
      <View style={[styles.noteBox, { backgroundColor: colors.warningContainer, borderColor: colors.warning }]}>
        <Feather name="info" size={16} color="#d97706" />
        <Text style={[styles.noteText, { color: "#92400e" }]}>
          You'll receive a notification once your account is approved. No action needed right now.
        </Text>
      </View>

      {/* Logout */}
      <Pressable
        onPress={handleLogout}
        disabled={loggingOut}
        style={({ pressed }) => [styles.logoutBtn, { borderColor: colors.border, opacity: pressed || loggingOut ? 0.7 : 1 }]}
      >
        {loggingOut ? (
          <ActivityIndicator size="small" color={colors.mutedForeground} />
        ) : (
          <Feather name="log-out" size={16} color={colors.mutedForeground} />
        )}
        <Text style={[styles.logoutText, { color: colors.mutedForeground }]}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, flexGrow: 1 },
  hero: {
    borderRadius: 28,
    padding: 28,
    marginBottom: 20,
    gap: 14,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { color: "rgba(255,255,255,0.9)", fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  heroTitle: { fontSize: 30, fontWeight: "800", color: "#fff", lineHeight: 36 },
  heroSub: { fontSize: 14, color: "rgba(255,255,255,0.85)", fontWeight: "500", lineHeight: 20 },
  pulseRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  pulseDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#4ade80" },
  pulseText: { color: "rgba(255,255,255,0.85)", fontSize: 13, fontWeight: "600" },
  card: { borderRadius: 20, padding: 20, marginBottom: 16 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 20 },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  stepRow: { flexDirection: "row", gap: 14, marginBottom: 20 },
  stepLeft: { alignItems: "center", width: 36 },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  stepLine: { width: 2, flex: 1, marginTop: 6 },
  stepContent: { flex: 1, paddingBottom: 4, gap: 4 },
  stepLabel: { fontSize: 15, fontWeight: "700" },
  stepSub: { fontSize: 13, fontWeight: "400", lineHeight: 18 },
  activePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  activeDot: { width: 6, height: 6, borderRadius: 3 },
  activePillText: { fontSize: 11, fontWeight: "700" },
  sectionLabel: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, borderBottomWidth: 1 },
  infoIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  infoLabel: { fontSize: 11, fontWeight: "600" },
  infoValue: { fontSize: 14, fontWeight: "700" },
  noteBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    marginBottom: 20,
  },
  noteText: { flex: 1, fontSize: 13, fontWeight: "500", lineHeight: 18 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  logoutText: { fontSize: 14, fontWeight: "600" },
});

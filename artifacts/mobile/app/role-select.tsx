import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

type Role = "rider" | "driver";

export default function RoleSelectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, updateRole, logout } = useAuth();
  const { hydrateFromAuth } = useDriver();
  const [selected, setSelected] = useState<Role | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  async function handleContinue() {
    if (!selected || !user) return;
    setLoading(true);
    setError("");
    try {
      const { user: apiUser, driver } = await updateRole(selected);
      if (selected === "driver") {
        if (driver) await hydrateFromAuth(apiUser, driver);
        router.replace("/(driver-tabs)/" as "/");
      } else {
        router.replace("/");
      }
    } catch {
      setError("Could not save your role. Please try again.");
      setLoading(false);
    }
  }

  async function handleBack() {
    await logout();
    router.replace("/login");
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.primary }]}>
        <Pressable onPress={handleBack} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color="#fff" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>مواصلة · Moasla</Text>
          <Text style={styles.headerSub}>Almost there — just one more step</Text>
        </View>
      </View>

      <View style={[styles.body, { paddingBottom: bottomPad + 24 }]}>
        <View style={styles.titleArea}>
          <Text style={[styles.title, { color: colors.foreground }]}>How will you use Moasla?</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Choose your role. This determines which app experience you get.
          </Text>
        </View>

        <View style={styles.cards}>
          {/* Rider Card */}
          <Pressable
            onPress={() => setSelected("rider")}
            style={[
              styles.card,
              {
                backgroundColor: selected === "rider" ? "#e8f0fe" : colors.surfaceContainerLowest,
                borderColor: selected === "rider" ? colors.primary : colors.border,
                borderWidth: selected === "rider" ? 2 : 1.5,
              },
            ]}
          >
            <View style={[styles.cardIcon, { backgroundColor: selected === "rider" ? colors.primary : colors.surfaceContainerHigh }]}>
              <Feather name="user" size={28} color={selected === "rider" ? "#fff" : colors.onSurfaceVariant} />
            </View>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: selected === "rider" ? colors.primary : colors.foreground }]}>
                I'm a Rider
              </Text>
              <Text style={[styles.cardSubtitle, { color: colors.mutedForeground }]}>
                Search routes, book seats, track trips
              </Text>
              <View style={styles.cardFeatures}>
                {["Search routes", "Book seats", "Track trips", "Manage bookings"].map((f) => (
                  <View key={f} style={styles.featureChip}>
                    <Feather name="check" size={11} color={selected === "rider" ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.featureChipText, { color: selected === "rider" ? colors.primary : colors.mutedForeground }]}>{f}</Text>
                  </View>
                ))}
              </View>
            </View>
            {selected === "rider" && (
              <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
                <Feather name="check" size={14} color="#fff" />
              </View>
            )}
          </Pressable>

          {/* Driver Card */}
          <Pressable
            onPress={() => setSelected("driver")}
            style={[
              styles.card,
              {
                backgroundColor: selected === "driver" ? "#e8f0fe" : colors.surfaceContainerLowest,
                borderColor: selected === "driver" ? colors.primary : colors.border,
                borderWidth: selected === "driver" ? 2 : 1.5,
              },
            ]}
          >
            <View style={[styles.cardIcon, { backgroundColor: selected === "driver" ? colors.primary : colors.surfaceContainerHigh }]}>
              <Feather name="truck" size={28} color={selected === "driver" ? "#fff" : colors.onSurfaceVariant} />
            </View>
            <View style={styles.cardText}>
              <View style={styles.cardTitleRow}>
                <Text style={[styles.cardTitle, { color: selected === "driver" ? colors.primary : colors.foreground }]}>
                  I'm a Driver
                </Text>
                <View style={[styles.captainBadge, { backgroundColor: selected === "driver" ? colors.primary : colors.surfaceContainerHigh }]}>
                  <Text style={[styles.captainBadgeText, { color: selected === "driver" ? "#fff" : colors.mutedForeground }]}>CAPTAIN</Text>
                </View>
              </View>
              <Text style={[styles.cardSubtitle, { color: colors.mutedForeground }]}>
                Join the fleet and earn on your schedule
              </Text>
              <View style={styles.cardFeatures}>
                {["Queue management", "Trip tracking", "Earn daily", "Driver dashboard"].map((f) => (
                  <View key={f} style={styles.featureChip}>
                    <Feather name="check" size={11} color={selected === "driver" ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.featureChipText, { color: selected === "driver" ? colors.primary : colors.mutedForeground }]}>{f}</Text>
                  </View>
                ))}
              </View>
              {selected === "driver" && (
                <View style={[styles.driverNote, { backgroundColor: "rgba(0,49,120,0.06)", borderColor: colors.border }]}>
                  <Feather name="info" size={12} color={colors.primary} />
                  <Text style={[styles.driverNoteText, { color: colors.primary }]}>
                    Your account will be submitted for admin approval.
                  </Text>
                </View>
              )}
            </View>
            {selected === "driver" && (
              <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
                <Feather name="check" size={14} color="#fff" />
              </View>
            )}
          </Pressable>
        </View>

        {!!error && (
          <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
        )}

        <Pressable
          onPress={handleContinue}
          disabled={!selected || loading}
          style={({ pressed }) => [
            styles.continueBtn,
            {
              backgroundColor: selected ? colors.primary : colors.surfaceContainerHigh,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          testID="role-continue-btn"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={[styles.continueBtnText, { color: selected ? "#fff" : colors.mutedForeground }]}>
              {selected === "rider"
                ? "Continue as Rider →"
                : selected === "driver"
                ? "Apply as Driver →"
                : "Select a role to continue"}
            </Text>
          )}
        </Pressable>

        <Text style={[styles.hint, { color: colors.mutedForeground }]}>
          Signed in as{" "}
          <Text style={{ fontWeight: "700", color: colors.foreground }}>{user?.name ?? "—"}</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 14,
  },
  backBtn: { marginBottom: 2 },
  headerText: { flex: 1 },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  headerSub: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: "500", marginTop: 2 },
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
    gap: 20,
  },
  titleArea: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { fontSize: 14, fontWeight: "500", lineHeight: 20 },
  cards: { gap: 14, flex: 1 },
  card: {
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    gap: 16,
    alignItems: "flex-start",
    position: "relative",
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  cardText: { flex: 1, gap: 6 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  cardTitle: { fontSize: 18, fontWeight: "800" },
  cardSubtitle: { fontSize: 13, fontWeight: "500", lineHeight: 18 },
  captainBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  captainBadgeText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  cardFeatures: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  featureChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: "rgba(0,0,0,0.04)",
    borderRadius: 8,
  },
  featureChipText: { fontSize: 11, fontWeight: "600" },
  driverNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 6,
  },
  driverNoteText: { fontSize: 11, fontWeight: "600", flex: 1, lineHeight: 16 },
  checkBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: { fontSize: 13, fontWeight: "600", textAlign: "center" },
  continueBtn: {
    paddingVertical: 18,
    borderRadius: 999,
    alignItems: "center",
  },
  continueBtnText: { fontSize: 17, fontWeight: "800" },
  hint: { fontSize: 13, textAlign: "center", fontWeight: "500" },
});

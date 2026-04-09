import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

type Role = "rider" | "driver";

export default function RoleSelectScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<Role | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  function handleContinue() {
    if (!selected) return;
    if (selected === "rider") {
      router.push("/signup");
    } else {
      router.push("/driver-signup");
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, backgroundColor: colors.primary }]}>
        <Pressable onPress={() => router.replace("/splash")} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color="#fff" />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>مواصلة · Moasla</Text>
          <Text style={styles.headerSub}>Join the platform</Text>
        </View>
      </View>

      <View style={[styles.body, { paddingBottom: bottomPad + 24 }]}>
        {/* Title */}
        <View style={styles.titleArea}>
          <Text style={[styles.title, { color: colors.foreground }]}>Who are you?</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Choose your role to get started. You can only pick one.
          </Text>
        </View>

        {/* Role Cards */}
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
                Book and manage your intercity trips
              </Text>
              <View style={styles.cardFeatures}>
                {["Search routes", "Book seats", "Track trips", "Manage bookings"].map((f) => (
                  <View key={f} style={styles.featureChip}>
                    <Feather name="check" size={11} color={selected === "rider" ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.featureChipText, { color: selected === "rider" ? colors.primary : colors.mutedForeground }]}>
                      {f}
                    </Text>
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
                  <Text style={[styles.captainBadgeText, { color: selected === "driver" ? "#fff" : colors.mutedForeground }]}>
                    CAPTAIN
                  </Text>
                </View>
              </View>
              <Text style={[styles.cardSubtitle, { color: colors.mutedForeground }]}>
                Join the fleet and earn on your schedule
              </Text>
              <View style={styles.cardFeatures}>
                {["Queue management", "Trip tracking", "Earn daily", "Driver dashboard"].map((f) => (
                  <View key={f} style={styles.featureChip}>
                    <Feather name="check" size={11} color={selected === "driver" ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.featureChipText, { color: selected === "driver" ? colors.primary : colors.mutedForeground }]}>
                      {f}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
            {selected === "driver" && (
              <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
                <Feather name="check" size={14} color="#fff" />
              </View>
            )}
          </Pressable>
        </View>

        {/* Continue Button */}
        <Pressable
          onPress={handleContinue}
          disabled={!selected}
          style={({ pressed }) => [
            styles.continueBtn,
            {
              backgroundColor: selected ? colors.primary : colors.surfaceContainerHigh,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          testID="role-continue-btn"
        >
          <Text style={[styles.continueBtnText, { color: selected ? "#fff" : colors.mutedForeground }]}>
            {selected === "rider"
              ? "Continue as Rider →"
              : selected === "driver"
              ? "Continue as Driver →"
              : "Select a role to continue"}
          </Text>
        </Pressable>

        {/* Already have account */}
        <Pressable onPress={() => router.push("/login")} style={styles.loginLink}>
          <Text style={[styles.loginLinkText, { color: colors.mutedForeground }]}>
            Already have an account?{" "}
            <Text style={{ color: colors.primary, fontWeight: "700" }}>Sign In</Text>
          </Text>
        </Pressable>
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
  captainBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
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
  continueBtn: {
    paddingVertical: 18,
    borderRadius: 999,
    alignItems: "center",
  },
  continueBtnText: { fontSize: 17, fontWeight: "800" },
  loginLink: { alignItems: "center", paddingVertical: 8 },
  loginLinkText: { fontSize: 14, fontWeight: "500" },
});

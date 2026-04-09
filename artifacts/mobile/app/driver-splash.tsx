import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const FEATURES = [
  { icon: "list" as const, text: "Manage your queue position in real-time" },
  { icon: "navigation" as const, text: "Track and complete intercity trips" },
  { icon: "dollar-sign" as const, text: "Earn and track your daily income" },
];

export default function DriverSplashScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 34;

  return (
    <View style={[styles.container, { backgroundColor: "#001f4e" }]}>
      <View style={[styles.content, { paddingTop: topPad, paddingBottom: bottomPad }]}>
        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={styles.iconRing}>
            <View style={styles.iconInner}>
              <Feather name="truck" size={44} color="#001f4e" />
            </View>
          </View>
          <View style={styles.brandRow}>
            <Text style={styles.brandArabic}>مواصلة</Text>
            <View style={styles.driverBadge}>
              <Feather name="shield" size={11} color="#fff" />
              <Text style={styles.driverBadgeText}>CAPTAIN</Text>
            </View>
          </View>
          <Text style={styles.brandEn}>Muasla Driver</Text>
          <Text style={styles.tagline}>Drive. Earn. Repeat.</Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.text} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Feather name={f.icon} size={18} color="#001f4e" />
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* CTA Buttons */}
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push("/driver-signup")}
            style={({ pressed }) => [styles.primaryBtn, { opacity: pressed ? 0.9 : 1 }]}
          >
            <Feather name="truck" size={18} color="#001f4e" />
            <Text style={[styles.primaryBtnText, { color: "#001f4e" }]}>
              Become a Driver / سجّل كسائق
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/driver-login")}
            style={({ pressed }) => [styles.secondaryBtn, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Text style={styles.secondaryBtnText}>
              Already a driver? Sign In
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/splash")}
            style={({ pressed }) => [styles.switchLink, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="user" size={14} color="rgba(255,255,255,0.5)" />
            <Text style={styles.switchLinkText}>Switch to Rider App</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
  },
  logoArea: { alignItems: "center", paddingTop: 48, gap: 10 },
  iconRing: {
    width: 120,
    height: 120,
    borderRadius: 36,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.15)",
  },
  iconInner: {
    width: 88,
    height: 88,
    borderRadius: 26,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandArabic: {
    fontSize: 38,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: -0.5,
  },
  driverBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  driverBadgeText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  brandEn: {
    fontSize: 18,
    fontWeight: "700",
    color: "rgba(255,255,255,0.7)",
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.5)",
    marginTop: 4,
  },
  features: { gap: 12 },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: "rgba(255,255,255,0.85)",
    lineHeight: 22,
  },
  actions: { gap: 12, paddingBottom: 8 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#fff",
    paddingVertical: 18,
    borderRadius: 18,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.3)",
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "rgba(255,255,255,0.85)",
  },
  switchLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
  },
  switchLinkText: {
    fontSize: 13,
    fontWeight: "500",
    color: "rgba(255,255,255,0.5)",
  },
});

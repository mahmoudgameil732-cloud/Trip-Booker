import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

export default function SplashScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 34;

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      <View style={[styles.content, { paddingTop: topPad, paddingBottom: bottomPad }]}>
        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={styles.iconRing}>
            <View style={styles.iconInner}>
              <Feather name="map-pin" size={48} color={colors.primary} />
            </View>
          </View>
          <Text style={styles.brandArabic}>مواصلة</Text>
          <Text style={styles.brandEn}>Moasla</Text>
          <Text style={styles.tagline}>Your Ride. Your Journey.</Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          {[
            { icon: "search" as const, text: "Find & book intercity trips" },
            { icon: "check-circle" as const, text: "Digital tickets & live tracking" },
            { icon: "star" as const, text: "Trusted by thousands of riders" },
          ].map((f) => (
            <View key={f.text} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Feather name={f.icon} size={18} color={colors.primary} />
              </View>
              <Text style={styles.featureText}>{f.text}</Text>
            </View>
          ))}
        </View>

        {/* CTA Buttons */}
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push("/signup")}
            style={({ pressed }) => [
              styles.primaryBtn,
              { backgroundColor: "#fff", opacity: pressed ? 0.9 : 1 },
            ]}
            testID="get-started-btn"
          >
            <Text style={[styles.primaryBtnText, { color: colors.primary }]}>
              Get Started / ابدأ الآن
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/login")}
            style={({ pressed }) => [
              styles.secondaryBtn,
              { borderColor: "rgba(255,255,255,0.5)", opacity: pressed ? 0.85 : 1 },
            ]}
            testID="login-btn-splash"
          >
            <Text style={styles.secondaryBtnText}>
              Already have an account? Sign In
            </Text>
          </Pressable>

          {/* Driver Portal */}
          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: "rgba(255,255,255,0.25)" }]} />
            <Text style={styles.dividerText}>or</Text>
            <View style={[styles.dividerLine, { backgroundColor: "rgba(255,255,255,0.25)" }]} />
          </View>

          <Pressable
            onPress={() => router.push("/driver-splash")}
            style={({ pressed }) => [
              styles.driverBtn,
              { backgroundColor: "rgba(255,255,255,0.12)", opacity: pressed ? 0.8 : 1 },
            ]}
            testID="driver-portal-btn"
          >
            <Feather name="truck" size={18} color="rgba(255,255,255,0.9)" />
            <Text style={styles.driverBtnText}>I'm a Driver · بوابة السائق</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
  },
  logoArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  iconRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  iconInner: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  brandArabic: {
    color: "#fff",
    fontSize: 48,
    fontWeight: "800",
    letterSpacing: -1,
  },
  brandEn: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 22,
    fontWeight: "600",
    letterSpacing: 4,
    textTransform: "uppercase",
    marginTop: -8,
  },
  tagline: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 14,
    fontWeight: "500",
    marginTop: 4,
  },
  features: {
    gap: 14,
    paddingVertical: 24,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 15,
    fontWeight: "600",
    flex: 1,
  },
  actions: {
    gap: 12,
    paddingBottom: 8,
  },
  primaryBtn: {
    paddingVertical: 18,
    borderRadius: 999,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtnText: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  secondaryBtn: {
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
    borderWidth: 1.5,
  },
  secondaryBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    color: "rgba(255,255,255,0.5)",
    fontSize: 13,
    fontWeight: "600",
  },
  driverBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  driverBtnText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 15,
    fontWeight: "600",
  },
});

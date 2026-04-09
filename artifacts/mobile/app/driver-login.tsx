import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

export default function DriverLoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useDriver();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  async function handleLogin() {
    if (!phone.trim() || !password.trim()) {
      setError("Please enter your phone/email and password.");
      return;
    }
    setLoading(true);
    setError("");
    const ok = await login(phone, password);
    setLoading(false);
    if (ok) {
      router.replace("/(driver-tabs)/" as "/");
    } else {
      setError("Invalid credentials. Please try again.");
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back */}
        <Pressable onPress={() => router.replace("/driver-splash")} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.primary} />
        </Pressable>

        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.badge, { backgroundColor: colors.secondaryContainer }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>Driver Portal</Text>
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Welcome Back,{"\n"}Captain</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Sign in to your driver account
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Phone or Email</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}>
              <Feather name="phone" size={18} color={colors.outline} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="e.g. +20 123 456 789"
                placeholderTextColor={colors.outline}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Password</Text>
              <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot?</Text>
            </View>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}>
              <Feather name="lock" size={18} color={colors.outline} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="••••••••"
                placeholderTextColor={colors.outline}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPw}
              />
              <Pressable onPress={() => setShowPw((v) => !v)} hitSlop={8}>
                <Feather name={showPw ? "eye-off" : "eye"} size={18} color={colors.outline} />
              </Pressable>
            </View>
          </View>

          {!!error && (
            <View style={[styles.errorBox, { backgroundColor: "#ffdad6", borderColor: "#ba1a1a" }]}>
              <Feather name="alert-circle" size={14} color="#ba1a1a" />
              <Text style={[styles.errorText, { color: "#ba1a1a" }]}>{error}</Text>
            </View>
          )}

          <Pressable
            onPress={handleLogin}
            style={({ pressed }) => [
              styles.loginBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 },
            ]}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Feather name="log-in" size={18} color="#fff" />
                <Text style={styles.loginBtnText}>Login to Dashboard</Text>
              </>
            )}
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Text style={[styles.footerText, { color: colors.mutedForeground }]}>
            New to the Moasla fleet?
          </Text>
          <Pressable
            onPress={() => router.push("/driver-signup")}
            style={({ pressed }) => [styles.signupBtn, { borderColor: colors.primary, opacity: pressed ? 0.8 : 1 }]}
          >
            <Feather name="user-plus" size={16} color={colors.primary} />
            <Text style={[styles.signupBtnText, { color: colors.primary }]}>Apply as Driver</Text>
          </Pressable>

          <Text style={[styles.riderLink, { color: colors.mutedForeground }]}>
            Looking for the{" "}
            <Text
              style={{ color: colors.primary, fontWeight: "700" }}
              onPress={() => router.replace("/login")}
            >
              Rider App?
            </Text>
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 24, flexGrow: 1 },
  backBtn: { marginBottom: 24 },
  header: { marginBottom: 36, gap: 10 },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  title: { fontSize: 34, fontWeight: "800", lineHeight: 40 },
  subtitle: { fontSize: 15, fontWeight: "500" },
  form: { gap: 20 },
  fieldGroup: { gap: 8 },
  label: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  labelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  forgotText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  inputIcon: {},
  input: { flex: 1, fontSize: 15, fontWeight: "500" },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  loginBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 16,
    marginTop: 4,
  },
  loginBtnText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  footer: { marginTop: 36, gap: 16, alignItems: "center" },
  divider: { width: "100%", height: 1 },
  footerText: { fontSize: 14, fontWeight: "500" },
  signupBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    width: "100%",
    justifyContent: "center",
  },
  signupBtnText: { fontSize: 15, fontWeight: "700" },
  riderLink: { fontSize: 14, fontWeight: "500" },
});

import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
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

import { useAuth } from "@/context/AuthContext";
import { useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();
  const { hydrateFromAuth } = useDriver();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleLogin = async () => {
    if (!identifier || !password) {
      setError("Please fill in all fields.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const { role, user: apiUser, driver } = await login(identifier, password);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (!role) {
        router.replace("/role-select");
      } else if (role === "driver") {
        if (driver) await hydrateFromAuth(apiUser, driver);
        router.replace("/(driver-tabs)/" as "/");
      } else {
        router.replace("/");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Invalid credentials. Please try again.";
      setError(msg);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Branding Header */}
      <View
        style={[
          styles.brandBar,
          { paddingTop: topPad, backgroundColor: "rgba(255,255,255,0.9)", borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.brandTitle, { color: colors.primary }]}>مواصلة | Moasla</Text>
        <Pressable style={styles.langBtn}>
          <Text style={[styles.langText, { color: colors.primary }]}>العربية</Text>
          <Feather name="globe" size={16} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={[styles.iconBg, { backgroundColor: colors.primary }]}>
            <Feather name="map-pin" size={36} color="#fff" />
          </View>
          <Text style={[styles.heroTitle, { color: colors.primary }]}>Welcome Back</Text>
          <Text style={[styles.heroSub, { color: colors.secondary }]}>
            Sign in to your Moasla account
          </Text>
        </View>

        {/* Card */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {/* Identifier */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.secondary }]}>Phone or email</Text>
            <View
              style={[
                styles.inputRow,
                { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border },
              ]}
            >
              <Feather name="user" size={18} color={colors.mutedForeground} />
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="e.g. +20100000000"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                keyboardType="email-address"
                style={[styles.input, { color: colors.foreground }]}
                testID="identifier-input"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.secondary }]}>Password</Text>
              <Text style={[styles.forgot, { color: colors.primaryContainer }]}>
                Forgot password?
              </Text>
            </View>
            <View
              style={[
                styles.inputRow,
                { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border },
              ]}
            >
              <Feather name="lock" size={18} color={colors.mutedForeground} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPass}
                style={[styles.input, { color: colors.foreground }]}
                testID="password-input"
              />
              <Pressable onPress={() => setShowPass(!showPass)}>
                <Feather name={showPass ? "eye-off" : "eye"} size={18} color={colors.mutedForeground} />
              </Pressable>
            </View>
          </View>

          {/* Error */}
          {!!error && (
            <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
          )}

          {/* Login Button */}
          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={({ pressed }) => [
              styles.loginBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            testID="login-btn"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginBtnText}>Log In / تسجيل الدخول</Text>
            )}
          </Pressable>
        </View>

        {/* Social Divider */}
        <View style={styles.divider}>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          <Text style={[styles.dividerText, { color: colors.mutedForeground }]}>or</Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Social Login */}
        <View style={styles.socialBtns}>
          <Pressable
            style={({ pressed }) => [
              styles.socialBtn,
              { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
            ]}
            testID="google-login-btn"
          >
            <Text style={[styles.socialIcon, { color: "#EA4335" }]}>G</Text>
            <Text style={[styles.socialLabel, { color: colors.foreground }]}>Continue with Google</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.socialBtn,
              { backgroundColor: "#000", borderColor: "#000", opacity: pressed ? 0.8 : 1 },
            ]}
            testID="apple-login-btn"
          >
            <Feather name="smartphone" size={18} color="#fff" />
            <Text style={[styles.socialLabel, { color: "#fff" }]}>Continue with Apple</Text>
          </Pressable>
        </View>

        {/* Sign Up Link */}
        <View style={styles.signupRow}>
          <Text style={[styles.signupText, { color: colors.mutedForeground }]}>
            New to Moasla?
          </Text>
          <Pressable onPress={() => router.push("/signup")}>
            <Text style={[styles.signupLink, { color: colors.primary }]}> Create account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  brandBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: "800",
  },
  langBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  langText: {
    fontSize: 14,
    fontWeight: "600",
  },
  content: {
    padding: 24,
    gap: 24,
    alignItems: "center",
  },
  hero: {
    alignItems: "center",
    gap: 12,
    marginTop: 16,
  },
  iconBg: {
    width: 80,
    height: 80,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#003178",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  heroSub: {
    fontSize: 15,
    fontWeight: "500",
  },
  card: {
    width: "100%",
    borderRadius: 20,
    padding: 24,
    gap: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  forgot: {
    fontSize: 12,
    fontWeight: "700",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    padding: 0,
  },
  error: {
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  loginBtn: {
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
    marginTop: 4,
  },
  loginBtnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },
  signupRow: {
    flexDirection: "row",
    justifyContent: "center",
  },
  signupText: {
    fontSize: 14,
    fontWeight: "500",
  },
  signupLink: {
    fontSize: 14,
    fontWeight: "700",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: "100%",
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 13,
    fontWeight: "600",
  },
  socialBtns: {
    width: "100%",
    gap: 10,
  },
  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1.5,
    width: "100%",
  },
  socialIcon: {
    fontSize: 18,
    fontWeight: "800",
    width: 20,
    textAlign: "center",
  },
  socialLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
});

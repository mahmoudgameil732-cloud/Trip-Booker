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

type Role = "rider" | "driver";

export default function SignupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signup } = useAuth();
  const { hydrateFromAuth } = useDriver();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [role, setRole] = useState<Role>("rider");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const handleSignup = async () => {
    if (!name || !email || !phone || !password) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const { role: savedRole, driver } = await signup(name, email, phone, password, role);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (savedRole === "driver") {
        const apiUser = { id: 0, name, phone, email, role: savedRole };
        if (driver) await hydrateFromAuth(apiUser, driver);
        router.replace("/driver");
      } else {
        router.replace("/");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not create account. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={[
          styles.brandBar,
          { paddingTop: topPad, backgroundColor: "rgba(255,255,255,0.9)", borderBottomColor: colors.border },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.primary} />
        </Pressable>
        <Text style={[styles.brandTitle, { color: colors.primary }]}>مواصلة | Moasla</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={[styles.iconBg, { backgroundColor: colors.primary }]}>
            <Feather name="user-plus" size={32} color="#fff" />
          </View>
          <Text style={[styles.heroTitle, { color: colors.primary }]}>Create Account</Text>
          <Text style={[styles.heroSub, { color: colors.secondary }]}>
            Join Moasla and start your journey
          </Text>
        </View>

        {/* Role Picker */}
        <View style={styles.roleSection}>
          <Text style={[styles.roleLabel, { color: colors.foreground }]}>I want to join as</Text>
          <View style={styles.roleRow}>
            <Pressable
              style={[
                styles.roleCard,
                {
                  backgroundColor: role === "rider" ? colors.primary : colors.card,
                  borderColor: role === "rider" ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setRole("rider")}
            >
              <Feather name="user" size={22} color={role === "rider" ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.roleCardTitle, { color: role === "rider" ? "#fff" : colors.foreground }]}>
                Rider
              </Text>
              <Text style={[styles.roleCardSub, { color: role === "rider" ? "rgba(255,255,255,0.75)" : colors.mutedForeground }]}>
                Book trips
              </Text>
              {role === "rider" && (
                <View style={styles.roleCheck}>
                  <Feather name="check-circle" size={16} color="#fff" />
                </View>
              )}
            </Pressable>

            <Pressable
              style={[
                styles.roleCard,
                {
                  backgroundColor: role === "driver" ? colors.primary : colors.card,
                  borderColor: role === "driver" ? colors.primary : colors.border,
                },
              ]}
              onPress={() => setRole("driver")}
            >
              <Feather name="truck" size={22} color={role === "driver" ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.roleCardTitle, { color: role === "driver" ? "#fff" : colors.foreground }]}>
                Driver
              </Text>
              <Text style={[styles.roleCardSub, { color: role === "driver" ? "rgba(255,255,255,0.75)" : colors.mutedForeground }]}>
                Drive & earn
              </Text>
              {role === "driver" && (
                <View style={styles.roleCheck}>
                  <Feather name="check-circle" size={16} color="#fff" />
                </View>
              )}
            </Pressable>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {/* Full Name */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.secondary }]}>Full Name</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
              <Feather name="user" size={18} color={colors.mutedForeground} />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your full name"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.input, { color: colors.foreground }]}
                testID="name-input"
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.secondary }]}>Email</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
              <Feather name="mail" size={18} color={colors.mutedForeground} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="your@email.com"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                keyboardType="email-address"
                style={[styles.input, { color: colors.foreground }]}
                testID="email-input"
              />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.secondary }]}>Phone Number</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
              <Feather name="phone" size={18} color={colors.mutedForeground} />
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="+201XXXXXXXXX"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="phone-pad"
                style={[styles.input, { color: colors.foreground }]}
                testID="phone-input"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.secondary }]}>Password</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
              <Feather name="lock" size={18} color={colors.mutedForeground} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="At least 6 characters"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPass}
                style={[styles.input, { color: colors.foreground }]}
                testID="signup-password-input"
              />
              <Pressable onPress={() => setShowPass(!showPass)}>
                <Feather name={showPass ? "eye-off" : "eye"} size={18} color={colors.mutedForeground} />
              </Pressable>
            </View>
          </View>

          {!!error && (
            <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
          )}

          <Pressable
            onPress={handleSignup}
            disabled={loading}
            style={({ pressed }) => [
              styles.btn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
            ]}
            testID="signup-btn"
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>
                {role === "driver" ? "Join as Driver / انضم كسائق" : "Create Account / إنشاء حساب"}
              </Text>
            )}
          </Pressable>

          <Text style={[styles.terms, { color: colors.mutedForeground }]}>
            By creating an account, you agree to our{" "}
            <Text style={{ color: colors.primary, fontWeight: "700" }}>Terms of Service</Text>
            {" "}and{" "}
            <Text style={{ color: colors.primary, fontWeight: "700" }}>Privacy Policy</Text>.
          </Text>
        </View>

        <View style={styles.loginRow}>
          <Text style={[styles.loginText, { color: colors.mutedForeground }]}>
            Already have an account?
          </Text>
          <Pressable onPress={() => router.push("/login")}>
            <Text style={[styles.loginLink, { color: colors.primary }]}> Sign In</Text>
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
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: "800",
  },
  content: {
    padding: 24,
    gap: 20,
    alignItems: "center",
  },
  hero: {
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  iconBg: {
    width: 72,
    height: 72,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#003178",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: "500",
  },
  roleSection: {
    width: "100%",
    gap: 10,
  },
  roleLabel: {
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  roleRow: {
    flexDirection: "row",
    gap: 12,
  },
  roleCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 2,
    padding: 16,
    alignItems: "center",
    gap: 6,
    position: "relative",
  },
  roleCardTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  roleCardSub: {
    fontSize: 12,
    fontWeight: "500",
  },
  roleCheck: {
    position: "absolute",
    top: 8,
    right: 8,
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
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: "700" },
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
  btn: {
    paddingVertical: 16,
    borderRadius: 999,
    alignItems: "center",
    marginTop: 4,
  },
  btnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },
  terms: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
  },
  loginText: { fontSize: 14, fontWeight: "500" },
  loginLink: { fontSize: 14, fontWeight: "700" },
});

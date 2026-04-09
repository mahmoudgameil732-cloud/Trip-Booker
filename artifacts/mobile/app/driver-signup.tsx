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

import { type ShiftPeriod, type VehicleType, useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

const STATIONS = [
  "Ramses Square Central",
  "Giza Main Station",
  "Heliopolis Transit Hub",
  "Maadi Metro Interchange",
  "October City Terminal",
  "Alexandria Sidi Gaber",
];

const COUNTRIES = ["Egypt", "Saudi Arabia", "UAE", "Jordan"];

export default function DriverSignupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signup } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState("Egypt");
  const [station, setStation] = useState("Ramses Square Central");
  const [vehicleType, setVehicleType] = useState<VehicleType>("microbus");
  const [shift, setShift] = useState<ShiftPeriod>("morning");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSignup() {
    if (!name.trim() || !phone.trim() || !password.trim()) {
      setError("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    setError("");
    await signup({ name, phone, email, password, country, station, vehicleType, shift });
    setLoading(false);
    router.replace("/driver-waiting");
  }

  type FeatherName = React.ComponentProps<typeof Feather>["name"];
  function VehicleOption({ type, label, icon }: { type: VehicleType; label: string; icon: FeatherName }) {
    const active = vehicleType === type;
    return (
      <Pressable
        onPress={() => setVehicleType(type)}
        style={[
          styles.vehicleOption,
          {
            backgroundColor: active ? colors.primary : colors.surfaceContainerLow,
            borderColor: active ? colors.primary : colors.border,
          },
        ]}
      >
        <Feather name={icon} size={22} color={active ? "#fff" : colors.onSurfaceVariant} />
        <Text style={[styles.vehicleLabel, { color: active ? "#fff" : colors.onSurface }]}>{label}</Text>
        {active && <Feather name="check-circle" size={16} color="#fff" style={{ marginLeft: "auto" }} />}
      </Pressable>
    );
  }

  function ShiftOption({ value, label, sub, icon }: { value: ShiftPeriod; label: string; sub: string; icon: "sun" | "sunset" | "moon" }) {
    const active = shift === value;
    return (
      <Pressable
        onPress={() => setShift(value)}
        style={[
          styles.shiftOption,
          {
            backgroundColor: active ? "#e8f0fe" : colors.surfaceContainerLow,
            borderColor: active ? colors.primary : "transparent",
          },
        ]}
      >
        <Feather name={icon} size={18} color={active ? colors.primary : colors.onSurfaceVariant} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.shiftLabel, { color: active ? colors.primary : colors.onSurface }]}>{label}</Text>
          <Text style={[styles.shiftSub, { color: active ? colors.primary : colors.mutedForeground }]}>{sub}</Text>
        </View>
        {active && <Feather name="check-circle" size={16} color={colors.primary} />}
      </Pressable>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.primary} />
        </Pressable>

        <View style={styles.header}>
          <View style={[styles.badge, { backgroundColor: colors.secondaryContainer }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>Driver Application</Text>
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>Join the{"\n"}Moasla Fleet</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            طلب انضمام سائق جديد
          </Text>
        </View>

        {/* Personal Info */}
        <View style={[styles.section, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}>Personal Information</Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Full Name *</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}>
              <Feather name="user" size={16} color={colors.outline} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="Ahmed Mansour"
                placeholderTextColor={colors.outline}
                value={name}
                onChangeText={setName}
              />
            </View>
          </View>

          <View style={styles.fieldRow}>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Phone *</Text>
              <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}>
                <Text style={{ color: colors.outline, fontWeight: "700", fontSize: 13 }}>+20</Text>
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  placeholder="10 1234 5678"
                  placeholderTextColor={colors.outline}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Email</Text>
              <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}>
                <Feather name="mail" size={16} color={colors.outline} />
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  placeholder="your@email.com"
                  placeholderTextColor={colors.outline}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Password *</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}>
              <Feather name="lock" size={16} color={colors.outline} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                placeholder="Create a strong password"
                placeholderTextColor={colors.outline}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>
        </View>

        {/* Assignment */}
        <View style={[styles.section, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}>Assignment Details</Text>

          <View style={styles.fieldRow}>
            <View style={[styles.fieldGroup, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Country</Text>
              <View style={[styles.pickerWrapper, { backgroundColor: colors.surfaceContainerHigh, borderColor: colors.border }]}>
                {COUNTRIES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setCountry(c)}
                    style={[
                      styles.pickerChip,
                      country === c && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "700", color: country === c ? "#fff" : colors.onSurfaceVariant }}>
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>Primary Station</Text>
            <View style={{ gap: 6 }}>
              {STATIONS.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setStation(s)}
                  style={[
                    styles.stationOption,
                    {
                      backgroundColor: station === s ? "#e8f0fe" : colors.surfaceContainerLow,
                      borderColor: station === s ? colors.primary : "transparent",
                    },
                  ]}
                >
                  <Feather name="map-pin" size={14} color={station === s ? colors.primary : colors.outline} />
                  <Text style={[styles.stationText, { color: station === s ? colors.primary : colors.onSurface }]}>
                    {s}
                  </Text>
                  {station === s && <Feather name="check" size={14} color={colors.primary} style={{ marginLeft: "auto" }} />}
                </Pressable>
              ))}
            </View>
          </View>
        </View>

        {/* Vehicle */}
        <View style={[styles.section, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}>Vehicle Type</Text>
          <VehicleOption type="microbus" label="Microbus" icon="truck" />
          <VehicleOption type="car" label="Car" icon="navigation" />
        </View>

        {/* Shift */}
        <View style={[styles.section, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.sectionTitle, { color: colors.onSurfaceVariant }]}>Preferred Shift</Text>
          <ShiftOption value="morning" label="Morning (صباحي)" sub="06:00 AM – 02:00 PM" icon="sun" />
          <ShiftOption value="afternoon" label="Afternoon (ظهر)" sub="02:00 PM – 10:00 PM" icon="sunset" />
          <ShiftOption value="night" label="Night (ليل)" sub="10:00 PM – 06:00 AM" icon="moon" />
        </View>

        {!!error && (
          <View style={[styles.errorBox, { backgroundColor: "#ffdad6", borderColor: "#ba1a1a" }]}>
            <Feather name="alert-circle" size={14} color="#ba1a1a" />
            <Text style={[styles.errorText, { color: "#ba1a1a" }]}>{error}</Text>
          </View>
        )}

        <Pressable
          onPress={handleSignup}
          disabled={loading}
          style={({ pressed }) => [styles.submitBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather name="user-check" size={18} color="#fff" />
              <Text style={styles.submitBtnText}>Submit Application</Text>
            </>
          )}
        </Pressable>

        <Text style={[styles.loginLink, { color: colors.mutedForeground }]}>
          Already approved?{" "}
          <Text style={{ color: colors.primary, fontWeight: "700" }} onPress={() => router.replace("/driver-login")}>
            Sign in
          </Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 24, flexGrow: 1 },
  backBtn: { marginBottom: 24 },
  header: { marginBottom: 28, gap: 10 },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  title: { fontSize: 32, fontWeight: "800", lineHeight: 38 },
  subtitle: { fontSize: 14, fontWeight: "500" },
  section: { borderRadius: 20, padding: 20, gap: 16, marginBottom: 16 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  fieldGroup: { gap: 8 },
  fieldRow: { flexDirection: "row", gap: 12 },
  label: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14, fontWeight: "500" },
  pickerWrapper: { flexDirection: "row", flexWrap: "wrap", gap: 6, borderRadius: 12, borderWidth: 1, padding: 10 },
  pickerChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  stationOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  stationText: { fontSize: 13, fontWeight: "600" },
  vehicleOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  vehicleLabel: { fontSize: 15, fontWeight: "700" },
  shiftOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  shiftLabel: { fontSize: 14, fontWeight: "700" },
  shiftSub: { fontSize: 12, fontWeight: "500" },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  errorText: { fontSize: 13, fontWeight: "600", flex: 1 },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 16,
    marginTop: 4,
    marginBottom: 20,
  },
  submitBtnText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  loginLink: { textAlign: "center", fontSize: 14, fontWeight: "500" },
});

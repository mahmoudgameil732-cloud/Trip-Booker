import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";

export default function DriverEndTripScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeTrip, endTrip } = useDriver();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const baseFare = 720;
  const peakBonus = 45;
  const platformFee = -85;
  const total = baseFare + peakBonus + platformFee;

  async function handleEndTrip() {
    await endTrip();
    router.replace("/driver/shift");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad + 40, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Completion header */}
      <View style={styles.completionHeader}>
        <View style={[styles.successIcon, { backgroundColor: colors.primaryContainer }]}>
          <Feather name="check-circle" size={36} color="#fff" />
        </View>
        <Text style={[styles.completionTitle, { color: colors.primary }]}>Trip Complete</Text>
        <Text style={[styles.completionTitleAr, { color: colors.foreground }]}>تم اكتمال الرحلة</Text>
        <Text style={[styles.completionSub, { color: colors.mutedForeground }]}>
          Great job! Trip complete on route {activeTrip?.route ?? "Cairo — Alexandria"}.{"\n"}Submit a new shift request to continue working.
        </Text>
      </View>

      {/* Route Summary */}
      <View style={[styles.summaryCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.summaryHeader}>
          <View>
            <Text style={[styles.summaryBadge, { color: colors.primary }]}>Route Summary</Text>
            <Text style={[styles.summaryRoute, { color: colors.foreground }]}>
              {activeTrip?.from ?? "6th of October"} → {activeTrip?.to ?? "Tahrir Square"}
            </Text>
          </View>
          <View style={[styles.vehicleBadge, { backgroundColor: colors.surfaceContainerHigh }]}>
            <Text style={[styles.vehicleBadgeText, { color: colors.primary }]}>#4421</Text>
          </View>
        </View>

        {/* Route Line */}
        <View style={styles.routeLine}>
          <View style={styles.routeStop}>
            <View style={[styles.routeDot, { backgroundColor: colors.primary }]}>
              <View style={styles.routeDotInner} />
            </View>
            <View>
              <Text style={[styles.routeStopLabel, { color: colors.mutedForeground }]}>Start Point</Text>
              <Text style={[styles.routeStopName, { color: colors.foreground }]}>
                {activeTrip?.from ?? "6th of October Station"}
              </Text>
            </View>
          </View>
          <View style={[styles.routeVertLine, { backgroundColor: colors.border }]} />
          <View style={styles.routeStop}>
            <View style={[styles.routeDot, { backgroundColor: "#602100" }]}>
              <View style={styles.routeDotInner} />
            </View>
            <View>
              <Text style={[styles.routeStopLabel, { color: colors.mutedForeground }]}>End Point</Text>
              <Text style={[styles.routeStopName, { color: colors.foreground }]}>
                {activeTrip?.to ?? "Tahrir Square Hub"}
              </Text>
            </View>
          </View>
        </View>

        {/* Metrics */}
        <View style={[styles.metricsRow, { borderTopColor: colors.border }]}>
          {[
            { label: "Distance", value: "32.4 KM" },
            { label: "Avg Speed", value: "45 KM/H" },
            { label: "Duration", value: "1h 12m" },
            { label: "Riders", value: String(activeTrip?.bookedSeats ?? 14) },
          ].map((m) => (
            <View key={m.label} style={styles.metric}>
              <Text style={[styles.metricValue, { color: colors.foreground }]}>{m.value}</Text>
              <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>{m.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Earning Breakdown */}
      <View style={[styles.earningsCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.earningsHeader}>
          <Text style={[styles.earningsTitle, { color: colors.foreground }]}>Earning Breakdown</Text>
          <Feather name="dollar-sign" size={20} color="#602100" />
        </View>

        {[
          { label: "Base Fare Revenue", value: `EGP ${baseFare}.00`, positive: true },
          { label: "Peak Hour Bonus", value: `+ EGP ${peakBonus}.00`, positive: true, highlight: true },
          { label: "Platform Fee", value: `EGP ${platformFee}.00`, positive: false },
        ].map((item) => (
          <View key={item.label} style={[styles.earningRow, { borderBottomColor: colors.border }]}>
            <Text style={[styles.earningLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
            <Text
              style={[
                styles.earningValue,
                { color: item.highlight ? colors.primary : item.positive ? colors.foreground : colors.destructive },
              ]}
            >
              {item.value}
            </Text>
          </View>
        ))}

        <View style={styles.earningTotalRow}>
          <Text style={[styles.earningTotalLabel, { color: colors.foreground }]}>Net Earnings</Text>
          <Text style={[styles.earningTotalValue, { color: colors.primary }]}>EGP {total}.00</Text>
        </View>

        {/* Trend */}
        <View style={[styles.trendRow, { backgroundColor: "#dcfce7" }]}>
          <Feather name="trending-up" size={16} color="#16a34a" />
          <Text style={[styles.trendText, { color: "#166534" }]}>↑ 12% vs yesterday — Great performance!</Text>
        </View>
      </View>

      {/* Payment Methods */}
      <View style={[styles.paymentCard, { backgroundColor: colors.surfaceContainerLowest }]}>
        <Text style={[styles.paymentTitle, { color: colors.foreground }]}>Payment Distribution</Text>
        {[
          { label: "Cash", value: "EGP 820", pct: 66, color: colors.primary },
          { label: "Visa / Card", value: "EGP 310", pct: 25, color: "#4f5e82" },
          { label: "Instapay", value: "EGP 110", pct: 9, color: "#602100" },
        ].map((p) => (
          <View key={p.label} style={styles.paymentMethod}>
            <View style={styles.paymentMethodRow}>
              <Text style={[styles.paymentMethodLabel, { color: colors.mutedForeground }]}>{p.label}</Text>
              <Text style={[styles.paymentMethodValue, { color: colors.foreground }]}>{p.value}</Text>
            </View>
            <View style={[styles.paymentBar, { backgroundColor: colors.surfaceContainerHighest }]}>
              <View style={[styles.paymentBarFill, { backgroundColor: p.color, width: `${p.pct}%` }]} />
            </View>
          </View>
        ))}
      </View>

      {/* Actions */}
      <Pressable
        onPress={handleEndTrip}
        style={({ pressed }) => [styles.newTripBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
      >
        <Feather name="send" size={18} color="#fff" />
        <View>
          <Text style={styles.newTripBtnText}>Request New Shift</Text>
          <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: 12, fontWeight: "500" }}>طلب شيفت جديد من المشرف</Text>
        </View>
      </Pressable>

      <Pressable
        onPress={() => router.replace("/driver")}
        style={({ pressed }) => [styles.dashboardBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
      >
        <Text style={[styles.dashboardBtnText, { color: colors.mutedForeground }]}>Back to Dashboard</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  completionHeader: { alignItems: "center", gap: 12, marginBottom: 28, paddingTop: 8 },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  completionTitle: { fontSize: 36, fontWeight: "800" },
  completionTitleAr: { fontSize: 22, fontWeight: "700" },
  completionSub: { fontSize: 14, fontWeight: "400", textAlign: "center", lineHeight: 20, maxWidth: 280 },
  summaryCard: { borderRadius: 20, padding: 20, marginBottom: 14 },
  summaryHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 },
  summaryBadge: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1 },
  summaryRoute: { fontSize: 20, fontWeight: "800", marginTop: 4 },
  vehicleBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  vehicleBadgeText: { fontSize: 13, fontWeight: "700" },
  routeLine: { gap: 0, marginBottom: 16 },
  routeStop: { flexDirection: "row", alignItems: "center", gap: 16 },
  routeDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  routeDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff" },
  routeVertLine: { width: 2, height: 28, marginLeft: 11, marginVertical: 2 },
  routeStopLabel: { fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8 },
  routeStopName: { fontSize: 15, fontWeight: "700" },
  metricsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 16,
    marginTop: 4,
  },
  metric: { flex: 1, alignItems: "center" },
  metricValue: { fontSize: 17, fontWeight: "900" },
  metricLabel: { fontSize: 10, fontWeight: "600", textTransform: "uppercase", marginTop: 2 },
  earningsCard: { borderRadius: 20, padding: 20, marginBottom: 14 },
  earningsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  earningsTitle: { fontSize: 16, fontWeight: "700" },
  earningRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1 },
  earningLabel: { fontSize: 14, fontWeight: "400" },
  earningValue: { fontSize: 14, fontWeight: "700" },
  earningTotalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 14 },
  earningTotalLabel: { fontSize: 16, fontWeight: "700" },
  earningTotalValue: { fontSize: 20, fontWeight: "900" },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginTop: 14,
  },
  trendText: { fontSize: 13, fontWeight: "600" },
  paymentCard: { borderRadius: 20, padding: 20, marginBottom: 14 },
  paymentTitle: { fontSize: 15, fontWeight: "700", marginBottom: 14 },
  paymentMethod: { marginBottom: 14, gap: 6 },
  paymentMethodRow: { flexDirection: "row", justifyContent: "space-between" },
  paymentMethodLabel: { fontSize: 13, fontWeight: "600" },
  paymentMethodValue: { fontSize: 15, fontWeight: "800" },
  paymentBar: { height: 4, borderRadius: 999 },
  paymentBarFill: { height: "100%", borderRadius: 999 },
  newTripBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 16,
    marginBottom: 10,
  },
  newTripBtnText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  dashboardBtn: { alignItems: "center", paddingVertical: 14, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  dashboardBtnText: { fontSize: 14, fontWeight: "600" },
});

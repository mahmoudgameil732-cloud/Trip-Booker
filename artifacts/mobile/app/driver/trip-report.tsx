import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { api, type ApiBookingRider } from "@/lib/api";

type Report = Awaited<ReturnType<typeof api.trips.getReport>>;

function fmtPaymentMethod(method: string | null) {
  const map: Record<string, string> = {
    cash: "Cash",
    vodafone_cash: "Vodafone Cash",
    instapay: "InstaPay",
    visa: "Visa / Card",
    card: "Visa / Card",
  };
  return map[method ?? "cash"] ?? method ?? "Cash";
}

function fmtPaymentIcon(method: string | null): string {
  const map: Record<string, string> = {
    cash: "dollar-sign",
    vodafone_cash: "smartphone",
    instapay: "zap",
    visa: "credit-card",
    card: "credit-card",
  };
  return map[method ?? "cash"] ?? "dollar-sign";
}

function fmtPaymentColor(method: string | null) {
  const map: Record<string, { bg: string; border: string; text: string }> = {
    cash:         { bg: "#f0fdf4", border: "#bbf7d0", text: "#16a34a" },
    vodafone_cash:{ bg: "#fff7ed", border: "#fed7aa", text: "#c2410c" },
    instapay:     { bg: "#eef2ff", border: "#c7d2fe", text: "#4338ca" },
    visa:         { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8" },
    card:         { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8" },
  };
  return map[method ?? "cash"] ?? { bg: "#f8fafc", border: "#e2e8f0", text: "#64748b" };
}

const BOOKING_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  confirmed: { label: "Confirmed", color: "#1d4ed8", bg: "#dbeafe" },
  boarded:   { label: "Boarded ✓", color: "#166534", bg: "#dcfce7" },
  no_show:   { label: "No-Show",   color: "#dc2626", bg: "#fee2e2" },
  completed: { label: "Completed", color: "#64748b", bg: "#f1f5f9" },
  pending:   { label: "Pending",   color: "#92400e", bg: "#fef3c7" },
};

export default function TripReportScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  async function loadReport() {
    if (!tripId) { setError("No trip ID provided"); setLoading(false); return; }
    try {
      const data = await api.trips.getReport(parseInt(tripId));
      setReport(data);
    } catch (e) {
      setError("Could not load trip report. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadReport(); }, [tripId]);

  async function updateBookingStatus(booking: ApiBookingRider, newStatus: string) {
    if (!tripId) return;
    Alert.alert(
      newStatus === "boarded" ? "Mark as Boarded" : "Mark as No-Show",
      newStatus === "boarded"
        ? `Confirm that ${booking.riderName ?? "this rider"} has boarded?`
        : `Mark ${booking.riderName ?? "this rider"} as no-show?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            setUpdatingId(booking.id);
            try {
              await api.trips.updateBookingStatus(parseInt(tripId), booking.id, newStatus);
              await loadReport();
            } catch {
              Alert.alert("Error", "Could not update booking. Please try again.");
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>Loading trip report…</Text>
      </View>
    );
  }

  if (error || !report) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background, padding: 32 }}>
        <Feather name="alert-circle" size={48} color={colors.destructive} />
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.foreground, marginTop: 16 }}>Report Unavailable</Text>
        <Text style={{ fontSize: 14, color: colors.mutedForeground, textAlign: "center", marginTop: 8 }}>{error ?? "An unknown error occurred."}</Text>
        <Pressable onPress={() => router.back()} style={[styles.backBtnLarge, { borderColor: colors.border, marginTop: 24 }]}>
          <Feather name="arrow-left" size={16} color={colors.primary} />
          <Text style={{ color: colors.primary, fontWeight: "700" }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const { trip, stats, bookings, cancelledBookings } = report;
  const paymentMethods = Object.entries(stats.paymentBreakdown);

  const tripStatusCfg: Record<string, { label: string; color: string; bg: string }> = {
    scheduled: { label: "Scheduled",  color: "#1d4ed8", bg: "#dbeafe" },
    active:    { label: "In Progress",color: "#166534", bg: "#dcfce7" },
    arrived:   { label: "Arrived",    color: "#92400e", bg: "#fef3c7" },
    completed: { label: "Completed",  color: "#64748b", bg: "#f1f5f9" },
    cancelled: { label: "Cancelled",  color: "#dc2626", bg: "#fee2e2" },
  };
  const statusCfg = tripStatusCfg[trip.status] ?? { label: trip.status, color: "#64748b", bg: "#f1f5f9" };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad + 8, paddingBottom: bottomPad + 32, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Back */}
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
        <Feather name="arrow-left" size={22} color={colors.primary} />
        <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 15 }}>Back</Text>
      </Pressable>

      {/* Trip Header */}
      <View style={[styles.tripHeader, { backgroundColor: colors.primary }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.tripHeaderLabel}>TRIP REPORT</Text>
            <Text style={styles.tripHeaderRoute}>{trip.routeName}</Text>
            <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 13, marginTop: 4 }}>
              {trip.fromCity} → {trip.toCity}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
            <Text style={{ color: statusCfg.color, fontSize: 11, fontWeight: "800" }}>{statusCfg.label}</Text>
          </View>
        </View>

        <View style={styles.tripMetaRow}>
          <View style={styles.tripMetaItem}>
            <Feather name="clock" size={13} color="rgba(255,255,255,0.7)" />
            <Text style={styles.tripMetaText}>{trip.departureTime} → {trip.arrivalTime ?? "—"}</Text>
          </View>
          <View style={styles.tripMetaItem}>
            <Feather name="layers" size={13} color="rgba(255,255,255,0.7)" />
            <Text style={styles.tripMetaText}>{trip.shiftPeriod ?? "—"}</Text>
          </View>
          {trip.vehicleLabel && (
            <View style={styles.tripMetaItem}>
              <Feather name="truck" size={13} color="rgba(255,255,255,0.7)" />
              <Text style={styles.tripMetaText}>{trip.vehicleLabel}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        {[
          { label: "Total Seats", value: String(stats.totalSeats), icon: "grid", color: "#64748b" },
          { label: "Booked", value: String(stats.bookedSeats), icon: "users", color: colors.primary },
          { label: "Available", value: String(stats.availableSeats), icon: "user-plus", color: "#16a34a" },
          { label: "Boarded ✓", value: String(stats.boardedCount), icon: "check-circle", color: "#166534" },
          { label: "Not Checked In", value: String(stats.notCheckedIn), icon: "clock", color: "#f59e0b" },
          { label: "No-Show", value: String(stats.noShowCount), icon: "user-x", color: "#dc2626" },
        ].map(s => (
          <View key={s.label} style={[styles.statBox, { backgroundColor: colors.surfaceContainerLowest }]}>
            <Feather name={s.icon as any} size={18} color={s.color} />
            <Text style={[styles.statBoxValue, { color: colors.foreground }]}>{s.value}</Text>
            <Text style={[styles.statBoxLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Earnings */}
      <View style={[styles.earningsCard, { backgroundColor: "#e8f0fe" }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: colors.primary, textTransform: "uppercase", letterSpacing: 0.5 }}>Total Collected</Text>
          <Text style={{ fontSize: 30, fontWeight: "900", color: colors.primary, marginTop: 4 }}>
            EGP {stats.totalEarnings.toLocaleString()}
          </Text>
          <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 4 }}>
            From {stats.totalRiders} rider{stats.totalRiders !== 1 ? "s" : ""} · {stats.bookedSeats} seat{stats.bookedSeats !== 1 ? "s" : ""}
          </Text>
        </View>
        <View style={[styles.earningsBadge, { backgroundColor: colors.primary }]}>
          <Feather name="dollar-sign" size={28} color="#fff" />
        </View>
      </View>

      {/* Payment Breakdown */}
      {paymentMethods.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Payment Methods</Text>
          <View style={{ gap: 8 }}>
            {paymentMethods.map(([method, data]) => {
              const pc = fmtPaymentColor(method);
              const pct = stats.totalRiders > 0 ? Math.round((data.count / stats.totalRiders) * 100) : 0;
              return (
                <View key={method} style={styles.paymentRow}>
                  <View style={[styles.payIconBox, { backgroundColor: pc.bg, borderColor: pc.border }]}>
                    <Feather name={fmtPaymentIcon(method) as any} size={16} color={pc.text} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>{fmtPaymentMethod(method)}</Text>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: pc.text }}>EGP {data.total.toLocaleString()}</Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
                      <View style={[styles.payBar, { backgroundColor: colors.surfaceContainerHighest }]}>
                        <View style={[styles.payBarFill, { width: `${pct}%` as any, backgroundColor: pc.text }]} />
                      </View>
                      <Text style={{ fontSize: 11, color: colors.mutedForeground, minWidth: 50 }}>{data.count} rider{data.count !== 1 ? "s" : ""} · {pct}%</Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* Rider Manifest */}
      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
        <View style={styles.cardHeaderRow}>
          <Text style={[styles.cardTitle, { color: colors.foreground, flex: 1 }]}>Rider Manifest</Text>
          <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
            <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>{bookings.length}</Text>
          </View>
        </View>

        {bookings.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No riders booked for this trip</Text>
        ) : (
          bookings.map((b, idx) => {
            const pc = fmtPaymentColor(b.paymentMethod);
            const sc = BOOKING_STATUS_CONFIG[b.status] ?? { label: b.status, color: "#64748b", bg: "#f1f5f9" };
            const isBoarded = b.status === "boarded" || b.confirmedByDriver;
            const isNoShow = b.status === "no_show";
            return (
              <View key={b.id} style={[styles.riderRow, idx < bookings.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                <View style={[styles.riderAvatar, { backgroundColor: isBoarded ? "#dcfce7" : isNoShow ? "#fee2e2" : "#e8f0fe" }]}>
                  {isBoarded ? (
                    <Feather name="check" size={18} color="#16a34a" />
                  ) : isNoShow ? (
                    <Feather name="user-x" size={18} color="#dc2626" />
                  ) : (
                    <Text style={{ fontSize: 15, fontWeight: "800", color: colors.primary }}>{(b.riderName ?? "?")[0].toUpperCase()}</Text>
                  )}
                </View>

                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: colors.foreground }}>{b.riderName ?? "Unknown Rider"}</Text>
                    <View style={[styles.miniStatusBadge, { backgroundColor: sc.bg }]}>
                      <Text style={{ fontSize: 10, fontWeight: "700", color: sc.color }}>{sc.label}</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                    {b.seats} seat{b.seats > 1 ? "s" : ""}{b.seatNumbers ? ` · Seats ${b.seatNumbers}` : ""} · {b.riderPhone}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <View style={[styles.smallBadge, { backgroundColor: pc.bg, borderColor: pc.border }]}>
                      <Feather name={fmtPaymentIcon(b.paymentMethod) as any} size={10} color={pc.text} />
                      <Text style={{ fontSize: 10, fontWeight: "700", color: pc.text }}>{fmtPaymentMethod(b.paymentMethod)}</Text>
                    </View>
                    <View style={[styles.smallBadge, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
                      <Text style={{ fontSize: 10, fontWeight: "700", color: colors.mutedForeground }}>EGP {b.totalPrice.toLocaleString()}</Text>
                    </View>
                    <View style={[styles.smallBadge, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
                      <Text style={{ fontSize: 10, fontWeight: "600", color: colors.mutedForeground }}>#{b.bookingCode ?? "—"}</Text>
                    </View>
                  </View>
                </View>

                {/* Quick actions */}
                {!isBoarded && !isNoShow && (
                  <View style={{ gap: 6 }}>
                    <Pressable
                      onPress={() => updateBookingStatus(b, "boarded")}
                      disabled={updatingId === b.id}
                      style={({ pressed }) => [styles.actionPill, { backgroundColor: "#dcfce7", opacity: pressed ? 0.8 : 1 }]}
                    >
                      {updatingId === b.id ? (
                        <ActivityIndicator size={12} color="#16a34a" />
                      ) : (
                        <Feather name="check" size={12} color="#16a34a" />
                      )}
                    </Pressable>
                    <Pressable
                      onPress={() => updateBookingStatus(b, "no_show")}
                      disabled={updatingId === b.id}
                      style={({ pressed }) => [styles.actionPill, { backgroundColor: "#fee2e2", opacity: pressed ? 0.8 : 1 }]}
                    >
                      <Feather name="x" size={12} color="#dc2626" />
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>

      {/* Cancelled Bookings */}
      {cancelledBookings.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.cardTitle, { color: colors.foreground, flex: 1 }]}>Cancelled Bookings</Text>
            <View style={[styles.countBadge, { backgroundColor: "#fee2e2" }]}>
              <Text style={{ color: "#dc2626", fontSize: 12, fontWeight: "700" }}>{cancelledBookings.length}</Text>
            </View>
          </View>
          {cancelledBookings.map((b, idx) => (
            <View key={b.id} style={[styles.riderRow, idx < cancelledBookings.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
              <View style={[styles.riderAvatar, { backgroundColor: "#fee2e2" }]}>
                <Feather name="x" size={16} color="#dc2626" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.mutedForeground }}>{b.riderName ?? "Unknown Rider"}</Text>
                <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                  {b.seats} seat{b.seats > 1 ? "s" : ""} · Ref #{b.bookingCode ?? "—"}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Back Button */}
      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => [styles.backBtnLarge, { borderColor: colors.border, opacity: pressed ? 0.8 : 1, marginTop: 8 }]}
      >
        <Feather name="arrow-left" size={16} color={colors.primary} />
        <Text style={{ color: colors.primary, fontWeight: "700" }}>Back to Trips</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  backBtn: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16 },
  backBtnLarge: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5 },
  tripHeader: { borderRadius: 20, padding: 20, marginBottom: 16, gap: 12 },
  tripHeaderLabel: { color: "rgba(255,255,255,0.75)", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  tripHeaderRoute: { color: "#fff", fontSize: 20, fontWeight: "800", marginTop: 4 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  tripMetaRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tripMetaItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  tripMetaText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "600" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  statBox: { flex: 1, minWidth: "30%", borderRadius: 14, padding: 14, alignItems: "center", gap: 6 },
  statBoxValue: { fontSize: 24, fontWeight: "900" },
  statBoxLabel: { fontSize: 10, fontWeight: "600", textAlign: "center", lineHeight: 14 },
  earningsCard: { borderRadius: 20, padding: 20, marginBottom: 14, flexDirection: "row", alignItems: "center" },
  earningsBadge: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 20, padding: 20, marginBottom: 14 },
  cardHeaderRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: "800" },
  countBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  paymentRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 },
  payIconBox: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  payBar: { flex: 1, height: 6, borderRadius: 999, overflow: "hidden" },
  payBarFill: { height: "100%", borderRadius: 999 },
  riderRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  riderAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  miniStatusBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  smallBadge: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  emptyText: { textAlign: "center", paddingVertical: 16, fontSize: 14 },
  actionPill: { width: 30, height: 30, borderRadius: 999, alignItems: "center", justifyContent: "center" },
});

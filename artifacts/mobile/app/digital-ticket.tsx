import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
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

import { useColors } from "@/hooks/useColors";
import type { AppColors } from "@/types/colors";
import { useBookings } from "@/context/BookingContext";

function TicketRow({ label, value, colors }: { label: string; value: string; colors: AppColors }) {
  return (
    <View style={styles.ticketRow}>
      <Text style={[styles.ticketLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.ticketValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

export default function DigitalTicketScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { getBooking } = useBookings();

  const booking = getBooking(bookingId ?? "");
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (!booking) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ padding: 20, color: colors.foreground }}>Ticket not found.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad, backgroundColor: colors.primary },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={20} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Digital Ticket</Text>
        <Pressable style={styles.shareBtn}>
          <Feather name="share-2" size={20} color="#fff" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Ticket Card */}
        <View style={[styles.ticket, { backgroundColor: colors.card }]}>
          {/* Header of ticket */}
          <View style={[styles.ticketHeader, { backgroundColor: colors.primary }]}>
            <View style={styles.ticketHeaderContent}>
              <Text style={styles.ticketBrand}>مواصلة | Moasla</Text>
              <Text style={styles.ticketTitle}>E-Ticket</Text>
            </View>
            <View style={styles.ticketStatus}>
              <Feather name="check-circle" size={20} color="#fff" />
              <Text style={styles.ticketStatusText}>Confirmed</Text>
            </View>
          </View>

          {/* Route Visual */}
          <View style={styles.routeSection}>
            <View style={styles.routeEnd}>
              <Text style={[styles.routeTime, { color: colors.foreground }]}>
                {booking.trip.departureTime}
              </Text>
              <Text style={[styles.routeCity, { color: colors.foreground }]}>
                {booking.trip.from}
              </Text>
            </View>
            <View style={styles.routeCenter}>
              <Text style={[styles.routeDuration, { color: colors.mutedForeground }]}>
                {booking.trip.duration}
              </Text>
              <View style={styles.routeLineContainer}>
                <View style={[styles.routeDot, { backgroundColor: colors.primary }]} />
                <View style={[styles.routeBar, { backgroundColor: colors.border }]} />
                <View style={[styles.routeDotEnd, { borderColor: colors.destructive }]} />
              </View>
            </View>
            <View style={[styles.routeEnd, { alignItems: "flex-end" }]}>
              <Text style={[styles.routeTime, { color: colors.foreground }]}>
                {booking.trip.arrivalTime}
              </Text>
              <Text style={[styles.routeCity, { color: colors.foreground }]}>
                {booking.trip.to}
              </Text>
            </View>
          </View>

          {/* Ticket Perforation */}
          <View style={styles.perforation}>
            <View style={[styles.perforHalf, { backgroundColor: colors.background }]} />
            <View style={styles.perforDots}>
              {Array.from({ length: 8 }).map((_, i) => (
                <View
                  key={i}
                  style={[styles.perforDot, { backgroundColor: colors.border }]}
                />
              ))}
            </View>
            <View style={[styles.perforHalf, { backgroundColor: colors.background }]} />
          </View>

          {/* Details */}
          <View style={styles.ticketDetails}>
            <TicketRow label="Booking Ref" value={booking.bookingRef} colors={colors} />
            <TicketRow label="Passenger" value={booking.passengerName} colors={colors} />
            <TicketRow label="Phone" value={booking.passengerPhone} colors={colors} />
            <TicketRow label="Seats" value={booking.seats.join(", ")} colors={colors} />
            <TicketRow label="Passengers" value={String(booking.passengers)} colors={colors} />
            {booking.trip.driverName ? (
              <TicketRow label="Driver / السائق" value={booking.trip.driverName} colors={colors} />
            ) : null}
            {booking.trip.vehicleNumber && booking.trip.vehicleNumber !== "#0000" ? (
              <TicketRow label="Vehicle No. / رقم العربية" value={booking.trip.vehicleNumber} colors={colors} />
            ) : null}
            <TicketRow label="Operator" value={booking.trip.operator} colors={colors} />
            <TicketRow label="Bus Type" value={booking.trip.busType} colors={colors} />
            <TicketRow label="Date" value={booking.trip.date} colors={colors} />
          </View>

          {/* QR Code Placeholder */}
          <View style={[styles.qrSection, { borderTopColor: colors.border }]}>
            <Text style={[styles.qrLabel, { color: colors.mutedForeground }]}>
              Scan at departure
            </Text>
            <View style={[styles.qrBox, { backgroundColor: colors.surfaceContainerLow, borderColor: colors.border }]}>
              <View style={styles.qrGrid}>
                {Array.from({ length: 6 }).map((_, row) =>
                  Array.from({ length: 6 }).map((__, col) => (
                    <View
                      key={`${row}-${col}`}
                      style={[
                        styles.qrCell,
                        {
                          backgroundColor:
                            (row + col) % 2 === 0 ? colors.primary : "transparent",
                        },
                      ]}
                    />
                  ))
                )}
              </View>
            </View>
          </View>
        </View>

        {/* Save & Share Actions */}
        <View style={styles.actionRow}>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
            ]}
            testID="save-ticket-btn"
          >
            <Feather name="download" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Save Ticket</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
            ]}
            testID="share-ticket-btn"
          >
            <Feather name="share-2" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Share</Text>
          </Pressable>
        </View>

        {/* Warning Note */}
        <View style={[styles.warningNote, { backgroundColor: "#fef3c7", borderColor: "#f59e0b" }]}>
          <Feather name="alert-triangle" size={16} color="#d97706" />
          <Text style={[styles.warningText, { color: "#92400e" }]}>
            Please present this ticket at the bus station gate. This is your proof of booking — keep it accessible.
          </Text>
        </View>

        {/* Live Track Button */}
        <Pressable
          onPress={() => router.push({ pathname: "/live-tracking", params: { bookingId: booking.id } })}
          style={({ pressed }) => [
            styles.trackBtn,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Feather name="map-pin" size={18} color="#fff" />
          <Text style={styles.trackBtnText}>Track Live Trip</Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace("/bookings")}
          style={({ pressed }) => [styles.ghostBtn, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={[styles.ghostBtnText, { color: colors.mutedForeground }]}>
            View All Bookings
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  shareBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: 20,
    gap: 16,
    alignItems: "center",
  },
  ticket: {
    width: "100%",
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#003178",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  ticketHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  ticketHeaderContent: { gap: 2 },
  ticketBrand: { color: "rgba(255,255,255,0.8)", fontSize: 12, fontWeight: "700" },
  ticketTitle: { color: "#fff", fontSize: 22, fontWeight: "800" },
  ticketStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  ticketStatusText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  routeSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
  },
  routeEnd: { gap: 4 },
  routeTime: { fontSize: 26, fontWeight: "800" },
  routeCity: { fontSize: 14, fontWeight: "700" },
  routeCenter: { flex: 1, alignItems: "center", gap: 6, paddingHorizontal: 12 },
  routeDuration: { fontSize: 12, fontWeight: "600" },
  routeLineContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  routeDot: { width: 8, height: 8, borderRadius: 4 },
  routeBar: { flex: 1, height: 1.5 },
  routeDotEnd: { width: 8, height: 8, borderRadius: 4, borderWidth: 2 },
  perforation: {
    flexDirection: "row",
    alignItems: "center",
    height: 24,
  },
  perforHalf: {
    width: 12,
    height: 24,
    borderRadius: 12,
  },
  perforDots: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  perforDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  ticketDetails: {
    padding: 20,
    gap: 12,
  },
  ticketRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ticketLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  ticketValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  qrSection: {
    alignItems: "center",
    padding: 20,
    borderTopWidth: 1,
    gap: 12,
  },
  qrLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  qrBox: {
    width: 100,
    height: 100,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  qrGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 72,
    height: 72,
    gap: 2,
  },
  qrCell: {
    width: 10,
    height: 10,
    borderRadius: 1,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: "700",
  },
  warningNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    width: "100%",
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },
  trackBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 999,
    width: "100%",
  },
  trackBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  ghostBtn: {
    alignItems: "center",
    paddingVertical: 10,
  },
  ghostBtnText: { fontSize: 14, fontWeight: "600" },
});

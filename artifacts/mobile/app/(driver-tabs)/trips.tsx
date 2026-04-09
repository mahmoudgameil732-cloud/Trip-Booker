import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Modal,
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

const BOOKED_SEATS = [
  { seat: 1, name: "Omar S.", phone: "+20 100 111 2233", paid: true },
  { seat: 2, name: "Sara M.", phone: "+20 100 222 3344", paid: true },
  { seat: 3, name: "Ahmed K.", phone: "+20 100 333 4455", paid: true },
  { seat: 5, name: "Mona R.", phone: "+20 100 444 5566", paid: false },
  { seat: 6, name: "Karim A.", phone: "+20 100 555 6677", paid: true },
  { seat: 8, name: "Layla N.", phone: "+20 100 666 7788", paid: true },
  { seat: 10, name: "Tarek B.", phone: "+20 100 777 8899", paid: true },
  { seat: 12, name: "Nadia F.", phone: "+20 100 888 9900", paid: false },
  { seat: 14, name: "Youssef H.", phone: "+20 100 999 0011", paid: true },
];

type SeatInfo = typeof BOOKED_SEATS[number];

export default function DriverTripsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activeTrip } = useDriver();
  const [selectedSeat, setSelectedSeat] = useState<SeatInfo | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  const bookedNums = new Set(BOOKED_SEATS.map((s) => s.seat));
  const totalSeats = 14;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Live Booking</Text>
          <Pressable
            onPress={() => router.push("/driver-trip-active")}
            style={({ pressed }) => [styles.viewMapBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          >
            <Feather name="map" size={14} color="#fff" />
            <Text style={styles.viewMapText}>Live Map</Text>
          </Pressable>
        </View>

        {/* Route Banner */}
        <View style={[styles.routeBanner, { backgroundColor: colors.primary }]}>
          <View>
            <Text style={styles.routeLabel}>Current Route</Text>
            <Text style={styles.routeName}>{activeTrip?.route ?? "Cairo — Alexandria Express"}</Text>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>
                Live Booking Active · {BOOKED_SEATS.length}/{totalSeats} Seats
              </Text>
            </View>
          </View>
          <View style={styles.occupancyBadge}>
            <Text style={styles.occupancyNum}>{BOOKED_SEATS.length}/{totalSeats}</Text>
            <Text style={styles.occupancyLabel}>Seats</Text>
          </View>
        </View>

        {/* New booking notification */}
        <View style={[styles.notifCard, { backgroundColor: "#ffdbcd", borderLeftColor: "#602100" }]}>
          <View style={[styles.notifIcon, { backgroundColor: "#602100" }]}>
            <Feather name="bell" size={16} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.notifTitle, { color: "#360f00" }]}>A rider booked with you / تم حجز مقعد</Text>
            <Text style={[styles.notifSub, { color: "#7d2d00" }]}>Seat #12 just reserved by Nadia F.</Text>
          </View>
          <Text style={[styles.notifTime, { color: "#602100" }]}>Just now</Text>
        </View>

        {/* Seat Map */}
        <View style={[styles.seatMapCard, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={styles.seatMapHeader}>
            <Text style={[styles.seatMapTitle, { color: colors.foreground }]}>Seat Plan</Text>
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.surfaceContainerHighest }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Free</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>Booked</Text>
              </View>
            </View>
          </View>

          {/* Bus shell */}
          <View style={[styles.busShell, { borderColor: colors.surfaceContainerHigh }]}>
            {/* Driver area */}
            <View style={[styles.driverArea, { borderBottomColor: colors.border }]}>
              <View style={[styles.steeringBox, { backgroundColor: colors.surfaceContainerHigh }]}>
                <Feather name="circle" size={18} color={colors.outline} />
              </View>
              <View style={[styles.driverBox, { backgroundColor: "#e8f0fe", borderColor: colors.primary }]}>
                <Feather name="user" size={16} color={colors.primary} />
              </View>
            </View>

            {/* Seats grid */}
            <View style={styles.seatsGrid}>
              {Array.from({ length: totalSeats }, (_, i) => i + 1).map((num) => {
                const info = BOOKED_SEATS.find((s) => s.seat === num);
                const booked = bookedNums.has(num);
                return (
                  <Pressable
                    key={num}
                    onPress={() => booked && setSelectedSeat(info ?? null)}
                    style={[
                      styles.seat,
                      booked
                        ? { backgroundColor: colors.primary }
                        : { backgroundColor: colors.surfaceContainerHighest, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.seatNum, { color: booked ? "#fff" : colors.onSurfaceVariant }]}>{num}</Text>
                    {booked && (
                      <Text style={styles.seatName} numberOfLines={1}>
                        {info?.name?.split(" ")[0]}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          <Pressable
            onPress={() => router.push("/driver-departure")}
            style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}
          >
            <Feather name="send" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Depart Station</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/driver-end-trip")}
            style={({ pressed }) => [
              styles.actionBtnOutline,
              { borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Feather name="check-circle" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnOutlineText, { color: colors.primary }]}>End Trip</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Rider Detail Modal */}
      <Modal visible={!!selectedSeat} transparent animationType="slide" onRequestClose={() => setSelectedSeat(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSelectedSeat(null)}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Rider Details</Text>
            {selectedSeat && (
              <View style={styles.modalContent}>
                <View style={[styles.avatarCircle, { backgroundColor: "#e8f0fe" }]}>
                  <Feather name="user" size={30} color={colors.primary} />
                </View>
                <Text style={[styles.riderName, { color: colors.foreground }]}>{selectedSeat.name}</Text>
                <Text style={[styles.riderSeat, { color: colors.mutedForeground }]}>Seat #{selectedSeat.seat}</Text>

                <View style={[styles.riderInfoRow, { backgroundColor: colors.surfaceContainerLow }]}>
                  <Feather name="phone" size={16} color={colors.primary} />
                  <Text style={[styles.riderInfoText, { color: colors.foreground }]}>{selectedSeat.phone}</Text>
                </View>
                <View style={[styles.riderInfoRow, { backgroundColor: colors.surfaceContainerLow }]}>
                  <Feather name="credit-card" size={16} color={selectedSeat.paid ? "#16a34a" : colors.warning} />
                  <Text style={[styles.riderInfoText, { color: selectedSeat.paid ? "#16a34a" : colors.warning }]}>
                    {selectedSeat.paid ? "Paid · Online" : "Pending Payment"}
                  </Text>
                </View>

                <View style={styles.modalActions}>
                  <Pressable
                    style={({ pressed }) => [styles.callBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Feather name="phone-call" size={16} color="#fff" />
                    <Text style={styles.callBtnText}>Call Rider</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setSelectedSeat(null)}
                    style={({ pressed }) => [styles.closeBtn, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
                  >
                    <Text style={[styles.closeBtnText, { color: colors.mutedForeground }]}>Close</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  pageTitle: { fontSize: 28, fontWeight: "800" },
  viewMapBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  viewMapText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  routeBanner: {
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  routeLabel: { color: "rgba(255,255,255,0.75)", fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  routeName: { color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 4 },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#4ade80" },
  liveText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "600" },
  occupancyBadge: { alignItems: "center" },
  occupancyNum: { color: "#fff", fontSize: 36, fontWeight: "900" },
  occupancyLabel: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: "600", textTransform: "uppercase" },
  notifCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderLeftWidth: 4,
    marginBottom: 14,
  },
  notifIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  notifTitle: { fontSize: 14, fontWeight: "700" },
  notifSub: { fontSize: 12, fontWeight: "500", marginTop: 2 },
  notifTime: { fontSize: 11, fontWeight: "600" },
  seatMapCard: { borderRadius: 20, padding: 20, marginBottom: 16 },
  seatMapHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  seatMapTitle: { fontSize: 16, fontWeight: "800" },
  legend: { flexDirection: "row", gap: 14 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 3 },
  legendText: { fontSize: 12, fontWeight: "600" },
  busShell: {
    borderRadius: 24,
    borderWidth: 4,
    padding: 16,
    alignSelf: "center",
    width: "100%",
    maxWidth: 300,
  },
  driverArea: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
  },
  steeringBox: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  driverBox: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  seatsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  seat: {
    width: 56,
    height: 56,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    gap: 2,
  },
  seatNum: { fontSize: 14, fontWeight: "800" },
  seatName: { fontSize: 8, fontWeight: "700", color: "rgba(255,255,255,0.9)" },
  actions: { gap: 10 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
  },
  actionBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  actionBtnOutline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  actionBtnOutlineText: { fontSize: 16, fontWeight: "700" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: "800", marginBottom: 20 },
  modalContent: { alignItems: "center", gap: 10 },
  avatarCircle: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center" },
  riderName: { fontSize: 22, fontWeight: "800" },
  riderSeat: { fontSize: 14, fontWeight: "600" },
  riderInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    width: "100%",
  },
  riderInfoText: { fontSize: 15, fontWeight: "600" },
  modalActions: { flexDirection: "row", gap: 10, width: "100%", marginTop: 10 },
  callBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  callBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  closeBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  closeBtnText: { fontSize: 15, fontWeight: "700" },
});

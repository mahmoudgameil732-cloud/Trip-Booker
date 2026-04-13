import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { api, type ApiBookingRider, type ApiTrip } from "@/lib/api";

type Tab = "current" | "upcoming" | "completed" | "reports";
type RiderInfo = ApiBookingRider;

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

function fmtPaymentIcon(method: string | null) {
  const map: Record<string, string> = {
    cash: "dollar-sign",
    vodafone_cash: "smartphone",
    instapay: "zap",
    visa: "credit-card",
    card: "credit-card",
  };
  return map[method ?? "cash"] ?? "dollar-sign";
}

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  scheduled:   { label: "Scheduled",   color: "#1d4ed8", bg: "#dbeafe" },
  confirmed:   { label: "Confirmed",   color: "#166534", bg: "#dcfce7" },
  in_progress: { label: "In Progress", color: "#92400e", bg: "#fef3c7" },
  active:      { label: "Active",      color: "#166534", bg: "#dcfce7" },
  arrived:     { label: "Arrived",     color: "#92400e", bg: "#fef3c7" },
  completed:   { label: "Completed",   color: "#64748b", bg: "#f1f5f9" },
  cancelled:   { label: "Cancelled",   color: "#dc2626", bg: "#fee2e2" },
  boarding:    { label: "Boarding",    color: "#7c3aed", bg: "#ede9fe" },
};

function StatusPill({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: "#64748b", bg: "#f1f5f9" };
  return (
    <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
      <Text style={{ color: cfg.color, fontSize: 11, fontWeight: "700" }}>{cfg.label}</Text>
    </View>
  );
}

export default function DriverTripsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, activeTrip, confirmTripReadiness } = useDriver();
  const [confirmingTripId, setConfirmingTripId] = useState<number | null>(null);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 84 : insets.bottom + 84;

  const [activeTab, setActiveTab] = useState<Tab>("current");
  const [allTrips, setAllTrips] = useState<ApiTrip[]>([]);
  const [tripData, setTripData] = useState<ApiTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedRider, setSelectedRider] = useState<RiderInfo | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchActiveTrip = useCallback(async () => {
    if (!activeTrip?.dbId) return;
    try {
      const data = await api.trips.getById(activeTrip.dbId);
      setTripData(data);
    } catch {}
  }, [activeTrip?.dbId]);

  const fetchAllTrips = useCallback(async () => {
    if (!driver?.dbId) return;
    try {
      const data = await api.trips.getDriverTrips(driver.dbId);
      setAllTrips(data);
    } catch {}
  }, [driver?.dbId]);

  useEffect(() => {
    setLoading(true);
    const jobs: Promise<void>[] = [fetchAllTrips()];
    if (activeTrip?.dbId) jobs.push(fetchActiveTrip());
    Promise.all(jobs).finally(() => setLoading(false));

    if (activeTrip?.dbId) {
      intervalRef.current = setInterval(fetchActiveTrip, 10000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [activeTrip?.dbId, fetchActiveTrip, fetchAllTrips]);

  const currentTrip = tripData ?? (activeTrip ? allTrips.find(t => t.id === activeTrip?.dbId) ?? null : null);
  const bookings: RiderInfo[] = (currentTrip?.bookings ?? []) as RiderInfo[];
  const totalSeats = currentTrip?.totalSeats ?? activeTrip?.totalSeats ?? 14;
  const bookedSeats = currentTrip?.bookedSeats ?? activeTrip?.bookedSeats ?? 0;
  const takenNums = new Set<number>((currentTrip as any)?.takenSeatNums ?? []);

  const upcomingTrips = allTrips
    .filter(t => t.status === "scheduled" || t.status === "confirmed")
    .sort((a, b) => {
      const da = (a as any).departureDate ?? "9999";
      const db_ = (b as any).departureDate ?? "9999";
      if (da !== db_) return da.localeCompare(db_);
      return a.departureTime.localeCompare(b.departureTime);
    });
  const completedTrips = allTrips.filter(t =>
    t.status === "completed" || t.status === "arrived" || t.status === "in_progress"
  );

  const tabs: { key: Tab; label: string; icon: string; count?: number }[] = [
    { key: "current", label: "Current", icon: "activity", count: activeTrip ? 1 : 0 },
    { key: "upcoming", label: "Upcoming", icon: "calendar", count: upcomingTrips.length },
    { key: "completed", label: "History", icon: "check-circle", count: completedTrips.length },
    { key: "reports", label: "Reports", icon: "bar-chart-2" },
  ];

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>Loading trips…</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Fixed Tab Header */}
      <View style={[styles.tabHeader, { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>My Trips</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
          {tabs.map(tab => (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[
                styles.tabBtn,
                activeTab === tab.key && { backgroundColor: colors.primary },
              ]}
            >
              <Feather name={tab.icon as any} size={13} color={activeTab === tab.key ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.tabBtnText, { color: activeTab === tab.key ? "#fff" : colors.mutedForeground }]}>
                {tab.label}
              </Text>
              {tab.count !== undefined && tab.count > 0 && (
                <View style={[styles.tabCount, { backgroundColor: activeTab === tab.key ? "rgba(255,255,255,0.3)" : colors.surfaceContainerHighest }]}>
                  <Text style={{ fontSize: 10, fontWeight: "800", color: activeTab === tab.key ? "#fff" : colors.foreground }}>{tab.count}</Text>
                </View>
              )}
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomPad, paddingHorizontal: 20, paddingTop: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* ── TAB: CURRENT ── */}
        {activeTab === "current" && (
          <>
            {!activeTrip ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surfaceContainerLowest }]}>
                <Feather name="activity" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Active Trip</Text>
                <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                  Join a shift and depart a station to start a live trip.
                </Text>
                <Pressable
                  onPress={() => router.push("/driver/shift")}
                  style={({ pressed }) => [styles.emptyBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
                >
                  <Feather name="play" size={16} color="#fff" />
                  <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>Start a Shift</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* Route Banner */}
                <View style={[styles.routeBanner, { backgroundColor: colors.primary }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.routeLabel}>ACTIVE TRIP · رحلة نشطة</Text>
                    <Text style={styles.routeName}>{currentTrip?.routeName ?? activeTrip.route ?? "—"}</Text>
                    <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 12, marginTop: 4 }}>
                      {currentTrip?.fromCity ?? activeTrip.from} → {currentTrip?.toCity ?? activeTrip.to}
                    </Text>
                    <View style={styles.liveRow}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveText}>Live · {bookedSeats}/{totalSeats} Seats Booked</Text>
                    </View>
                  </View>
                  <View style={styles.occupancyBadge}>
                    <Text style={styles.occupancyNum}>{bookedSeats}</Text>
                    <Text style={styles.occupancyLabel}>Booked</Text>
                  </View>
                </View>

                {/* Time Row */}
                <View style={[styles.metaRow, { backgroundColor: colors.surfaceContainerLowest }]}>
                  <View style={styles.metaBlock}>
                    <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Departure</Text>
                    <Text style={[styles.metaValue, { color: colors.foreground }]}>{currentTrip?.departureTime ?? activeTrip.departureTime}</Text>
                  </View>
                  <Feather name="arrow-right" size={14} color={colors.mutedForeground} />
                  <View style={styles.metaBlock}>
                    <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Arrival</Text>
                    <Text style={[styles.metaValue, { color: colors.foreground }]}>{currentTrip?.arrivalTime ?? activeTrip.arrivalTime ?? "—"}</Text>
                  </View>
                  <View style={[styles.dividerV, { backgroundColor: colors.border }]} />
                  <View style={styles.metaBlock}>
                    <Text style={[styles.metaLabel, { color: colors.mutedForeground }]}>Free Seats</Text>
                    <Text style={[styles.metaValue, { color: (totalSeats - bookedSeats) === 0 ? colors.destructive : "#16a34a" }]}>
                      {totalSeats - bookedSeats}
                    </Text>
                  </View>
                </View>

                {/* Seat Map */}
                <View style={[styles.seatMapCard, { backgroundColor: colors.surfaceContainerLowest }]}>
                  <View style={styles.seatMapHeader}>
                    <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Seat Plan</Text>
                    <View style={styles.legend}>
                      {[["Free", colors.surfaceContainerHighest], ["Booked", colors.primary]].map(([l, c]) => (
                        <View key={l} style={styles.legendItem}>
                          <View style={[styles.legendDot, { backgroundColor: c as string }]} />
                          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{l}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                  <View style={[styles.busShell, { borderColor: colors.surfaceContainerHigh }]}>
                    <View style={[styles.driverArea, { borderBottomColor: colors.border }]}>
                      <View style={[styles.steeringBox, { backgroundColor: colors.surfaceContainerHigh }]}>
                        <Feather name="circle" size={18} color={colors.mutedForeground} />
                      </View>
                      <View style={[styles.driverBox, { backgroundColor: "#e8f0fe", borderColor: colors.primary }]}>
                        <Feather name="user" size={16} color={colors.primary} />
                      </View>
                    </View>
                    <View style={styles.seatsGrid}>
                      {Array.from({ length: totalSeats }, (_, i) => i + 1).map(num => {
                        const booked = takenNums.has(num);
                        const booking = bookings.find(b => b.seatNumbers?.split(",").map(Number).includes(num));
                        return (
                          <Pressable
                            key={num}
                            onPress={() => booked && booking && setSelectedRider(booking)}
                            style={[
                              styles.seat,
                              booked
                                ? { backgroundColor: colors.primary }
                                : { backgroundColor: colors.surfaceContainerHighest, borderColor: colors.border },
                            ]}
                          >
                            <Text style={[styles.seatNum, { color: booked ? "#fff" : colors.mutedForeground }]}>{num}</Text>
                            {booked && booking && (
                              <Text style={styles.seatName} numberOfLines={1}>{(booking.riderName ?? "?").split(" ")[0]}</Text>
                            )}
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>

                {/* Passenger List */}
                <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
                  <View style={styles.cardHeader}>
                    <Text style={[styles.sectionTitle, { color: colors.foreground, flex: 1 }]}>Booked Passengers</Text>
                    <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.countBadgeText}>{bookings.length}</Text>
                    </View>
                  </View>
                  {bookings.length === 0 ? (
                    <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No bookings yet</Text>
                  ) : (
                    bookings.map((b, idx) => (
                      <Pressable
                        key={b.id}
                        onPress={() => setSelectedRider(b)}
                        style={[styles.riderRow, idx < bookings.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
                      >
                        <View style={[styles.riderAvatar, { backgroundColor: "#e8f0fe" }]}>
                          <Text style={[styles.riderAvatarText, { color: colors.primary }]}>{(b.riderName ?? "?")[0].toUpperCase()}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.riderName, { color: colors.foreground }]}>{b.riderName ?? "Unknown Rider"}</Text>
                          <Text style={[styles.riderSub, { color: colors.mutedForeground }]}>
                            {b.seats} seat{b.seats > 1 ? "s" : ""}{b.seatNumbers ? ` · Seats ${b.seatNumbers}` : ""}
                          </Text>
                        </View>
                        <View style={{ alignItems: "flex-end", gap: 4 }}>
                          <View style={[styles.payBadge, { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" }]}>
                            <Feather name={fmtPaymentIcon(b.paymentMethod) as any} size={10} color="#16a34a" />
                            <Text style={{ fontSize: 10, fontWeight: "700", color: "#16a34a" }}>{fmtPaymentMethod(b.paymentMethod)}</Text>
                          </View>
                          {b.confirmedByDriver && (
                            <View style={[styles.payBadge, { backgroundColor: "#dbeafe", borderColor: "#bfdbfe" }]}>
                              <Feather name="check" size={10} color="#1d4ed8" />
                              <Text style={{ fontSize: 10, fontWeight: "700", color: "#1d4ed8" }}>Checked In</Text>
                            </View>
                          )}
                        </View>
                      </Pressable>
                    ))
                  )}
                </View>

                {/* Actions */}
                <View style={{ gap: 10 }}>
                  <Pressable
                    onPress={() => router.push("/driver/trip-active")}
                    style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Feather name="activity" size={18} color="#fff" />
                    <Text style={styles.actionBtnText}>Live Trip Details</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => router.push("/driver/departure")}
                    style={({ pressed }) => [styles.actionBtnOutline, { borderColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Feather name="send" size={18} color={colors.primary} />
                    <Text style={[styles.actionBtnOutlineText, { color: colors.primary }]}>Depart Station</Text>
                  </Pressable>
                </View>
              </>
            )}
          </>
        )}

        {/* ── TAB: UPCOMING ── */}
        {activeTab === "upcoming" && (
          <>
            {upcomingTrips.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surfaceContainerLowest }]}>
                <Feather name="calendar" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Scheduled Trips</Text>
                <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                  No upcoming trips are assigned to you yet. Contact admin to add trips to your schedule.
                </Text>
              </View>
            ) : (
              upcomingTrips.map(t => (
                <View key={t.id} style={{ backgroundColor: colors.surfaceContainerLowest, borderRadius: 18, marginBottom: 10, overflow: "hidden" }}>
                  <Pressable
                    onPress={() => router.push({ pathname: "/driver/trip-report", params: { tripId: String(t.id) } })}
                    style={{ padding: 16 }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                      <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: t.status === "confirmed" ? "#dcfce7" : "#dbeafe", alignItems: "center", justifyContent: "center" }}>
                        <Feather name={t.status === "confirmed" ? "check-circle" : "clock"} size={20} color={t.status === "confirmed" ? "#16a34a" : "#1d4ed8"} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, fontWeight: "800", color: colors.foreground }}>{t.routeName}</Text>
                        <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 2 }}>
                          {t.fromCity} → {t.toCity}
                        </Text>
                        <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground, marginTop: 4 }}>
                          {(() => {
                            const [h, m] = t.departureTime.split(":").map(Number);
                            const suffix = h >= 12 ? "PM" : "AM";
                            const hour = h % 12 || 12;
                            return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
                          })()}
                          {(t as any).departureDate ? ` · ${(t as any).departureDate}` : ""}
                        </Text>
                        <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2 }}>
                          {t.bookedSeats}/{t.totalSeats} seats booked
                        </Text>
                      </View>
                      <StatusPill status={t.status} />
                    </View>
                  </Pressable>
                  {/* Confirm Readiness — only for scheduled trips */}
                  {t.status === "scheduled" && (
                    <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
                      <Pressable
                        onPress={async () => {
                          setConfirmingTripId(t.id);
                          try {
                            await confirmTripReadiness(t.id);
                            await fetchAllTrips();
                            Alert.alert("✓ Confirmed", "Riders have been notified that you are ready for departure.");
                          } catch {
                            Alert.alert("Error", "Could not confirm readiness. Please try again.");
                          } finally {
                            setConfirmingTripId(null);
                          }
                        }}
                        disabled={confirmingTripId === t.id}
                        style={({ pressed }) => [{
                          backgroundColor: confirmingTripId === t.id ? "#86efac" : "#16a34a",
                          borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16,
                          flexDirection: "row" as const, alignItems: "center" as const, justifyContent: "center" as const,
                          gap: 8, opacity: pressed ? 0.85 : 1,
                        }]}
                      >
                        {confirmingTripId === t.id
                          ? <ActivityIndicator size="small" color="#fff" />
                          : <Feather name="check-circle" size={16} color="#fff" />
                        }
                        <Text style={{ color: "#fff", fontSize: 14, fontWeight: "700" }}>
                          {confirmingTripId === t.id ? "Confirming..." : "Confirm Readiness · أنا جاهز"}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                  {t.status === "confirmed" && (
                    <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
                      <View style={{ backgroundColor: "#f0fdf4", borderRadius: 10, padding: 10, flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Feather name="bell" size={14} color="#16a34a" />
                        <Text style={{ fontSize: 12, color: "#166534", fontWeight: "600", flex: 1 }}>
                          Riders notified — they know you're ready · تم إخطار الركاب
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              ))
            )}
          </>
        )}

        {/* ── TAB: COMPLETED (HISTORY) ── */}
        {activeTab === "completed" && (
          <>
            {completedTrips.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.surfaceContainerLowest }]}>
                <Feather name="check-circle" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Completed Trips Yet</Text>
                <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                  Completed trips will appear here. Your trip history is stored and accessible at any time.
                </Text>
              </View>
            ) : (
              completedTrips.map(t => (
                <TripCard
                  key={t.id}
                  trip={t}
                  colors={colors}
                  onPress={() => router.push({ pathname: "/driver/trip-report", params: { tripId: String(t.id) } })}
                  showReport
                />
              ))
            )}
          </>
        )}

        {/* ── TAB: REPORTS ── */}
        {activeTab === "reports" && (
          <ShiftSummary trips={allTrips} colors={colors} />
        )}
      </ScrollView>

      {/* Rider Detail Modal */}
      <Modal visible={!!selectedRider} transparent animationType="slide" onRequestClose={() => setSelectedRider(null)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSelectedRider(null)}>
          <View style={[styles.modalSheet, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Rider Details</Text>
            {selectedRider && (
              <View style={styles.modalContent}>
                <View style={[styles.avatarCircle, { backgroundColor: "#e8f0fe" }]}>
                  <Feather name="user" size={30} color={colors.primary} />
                </View>
                <Text style={[styles.riderNameLarge, { color: colors.foreground }]}>{selectedRider.riderName ?? "Unknown Rider"}</Text>
                <Text style={{ color: colors.mutedForeground, fontSize: 14, fontWeight: "600" }}>
                  {selectedRider.seats} seat{selectedRider.seats > 1 ? "s" : ""}
                  {selectedRider.seatNumbers ? ` · Seats ${selectedRider.seatNumbers}` : ""}
                </Text>

                {[
                  { icon: "phone", label: selectedRider.riderPhone ?? "No phone" },
                  { icon: "hash", label: `Ref: ${selectedRider.bookingCode ?? "—"}` },
                  { icon: fmtPaymentIcon(selectedRider.paymentMethod), label: fmtPaymentMethod(selectedRider.paymentMethod) },
                  { icon: "dollar-sign", label: `EGP ${selectedRider.totalPrice?.toFixed(0) ?? "—"}` },
                ].map((item, i) => (
                  <View key={i} style={[styles.riderInfoRow, { backgroundColor: colors.surfaceContainerLow }]}>
                    <Feather name={item.icon as any} size={16} color={colors.primary} />
                    <Text style={[styles.riderInfoText, { color: colors.foreground }]}>{item.label}</Text>
                  </View>
                ))}

                <View style={{ flexDirection: "row", gap: 8, width: "100%", marginTop: 4 }}>
                  {!selectedRider.confirmedByDriver && (
                    <Pressable
                      style={({ pressed }) => [styles.closeBtn, { flex: 1, backgroundColor: "#dcfce7", borderColor: "#bbf7d0", opacity: pressed ? 0.8 : 1 }]}
                      onPress={async () => {
                        try {
                          const tid = currentTrip?.id ?? activeTrip?.dbId ?? 0;
                          await api.trips.updateBookingStatus(tid, selectedRider.id, "boarded");
                          setSelectedRider({ ...selectedRider, confirmedByDriver: true, status: "boarded" });
                          fetchActiveTrip();
                        } catch {}
                      }}
                    >
                      <Feather name="check" size={16} color="#16a34a" />
                      <Text style={{ color: "#16a34a", fontWeight: "700", fontSize: 13 }}>Mark Boarded</Text>
                    </Pressable>
                  )}
                  <Pressable
                    onPress={() => setSelectedRider(null)}
                    style={({ pressed }) => [styles.closeBtn, { flex: 1, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}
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

// ── Sub-component: TripCard ──────────────────────────────────────
function TripCard({ trip, colors, onPress, showReport }: {
  trip: ApiTrip;
  colors: ReturnType<typeof useColors>;
  onPress: () => void;
  showReport?: boolean;
}) {
  const bookedSeats = trip.bookedSeats ?? 0;
  const totalSeats = trip.totalSeats ?? 14;
  const occupancy = Math.round((bookedSeats / totalSeats) * 100);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tripCard, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.border, opacity: pressed ? 0.9 : 1 }]}
    >
      <View style={styles.tripCardTop}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.tripCardRoute, { color: colors.foreground }]}>{trip.routeName}</Text>
          <Text style={[styles.tripCardCities, { color: colors.mutedForeground }]}>{trip.fromCity} → {trip.toCity}</Text>
        </View>
        <StatusPill status={trip.status} />
      </View>

      <View style={styles.tripCardMeta}>
        <View style={styles.metaItem}>
          <Feather name="clock" size={12} color={colors.mutedForeground} />
          <Text style={[styles.metaItemText, { color: colors.mutedForeground }]}>{trip.departureTime}</Text>
        </View>
        <View style={styles.metaItem}>
          <Feather name="users" size={12} color={colors.mutedForeground} />
          <Text style={[styles.metaItemText, { color: colors.mutedForeground }]}>{bookedSeats}/{totalSeats} seats</Text>
        </View>
        <View style={styles.metaItem}>
          <Feather name="trending-up" size={12} color={colors.mutedForeground} />
          <Text style={[styles.metaItemText, { color: colors.mutedForeground }]}>{occupancy}% full</Text>
        </View>
      </View>

      {/* Occupancy bar */}
      <View style={[styles.miniBar, { backgroundColor: colors.surfaceContainerHighest }]}>
        <View style={[styles.miniBarFill, {
          width: `${occupancy}%` as any,
          backgroundColor: occupancy >= 80 ? "#16a34a" : occupancy >= 50 ? colors.primary : "#f59e0b",
        }]} />
      </View>

      {showReport && (
        <View style={[styles.reportLink, { borderTopColor: colors.border }]}>
          <Feather name="bar-chart-2" size={13} color={colors.primary} />
          <Text style={{ color: colors.primary, fontWeight: "700", fontSize: 12 }}>View Full Report</Text>
          <Feather name="chevron-right" size={13} color={colors.primary} />
        </View>
      )}
    </Pressable>
  );
}

// ── Sub-component: Shift Summary ──────────────────────────────────
function ShiftSummary({ trips, colors }: { trips: ApiTrip[]; colors: ReturnType<typeof useColors> }) {
  const completed = trips.filter(t => t.status === "completed" || t.status === "arrived");
  const upcoming = trips.filter(t => t.status === "scheduled");
  const totalRiders = completed.reduce((s, t) => s + (t.bookedSeats ?? 0), 0);
  const totalEarnings = completed.reduce((s, t) => s + ((t.bookedSeats ?? 0) * (t.price ?? 0)), 0);

  const stats = [
    { label: "Completed Trips", value: String(completed.length), icon: "check-circle", color: "#16a34a", bg: "#dcfce7" },
    { label: "Upcoming Trips", value: String(upcoming.length), icon: "calendar", color: "#1d4ed8", bg: "#dbeafe" },
    { label: "Total Riders Served", value: String(totalRiders), icon: "users", color: "#7c3aed", bg: "#ede9fe" },
    { label: "Estimated Earnings", value: `EGP ${totalEarnings.toLocaleString()}`, icon: "dollar-sign", color: "#92400e", bg: "#fef3c7" },
  ];

  return (
    <View style={{ gap: 14 }}>
      <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 4 }]}>Shift Summary</Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {stats.map(s => (
          <View key={s.label} style={[styles.statCard, { backgroundColor: colors.surfaceContainerLowest, flex: 1, minWidth: "44%" }]}>
            <View style={[styles.statIcon, { backgroundColor: s.bg }]}>
              <Feather name={s.icon as any} size={20} color={s.color} />
            </View>
            <Text style={[styles.statValue, { color: colors.foreground }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 12 }]}>Trip History</Text>
        {completed.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No completed trips yet</Text>
        ) : (
          completed.map((t, idx) => (
            <View key={t.id} style={[styles.historyRow, idx < completed.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>{t.routeName}</Text>
                <Text style={{ fontSize: 11, color: colors.mutedForeground }}>{t.fromCity} → {t.toCity} · {t.departureTime}</Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: colors.foreground }}>{t.bookedSeats}/{t.totalSeats} seats</Text>
                <Text style={{ fontSize: 11, color: "#16a34a", fontWeight: "600" }}>EGP {((t.bookedSeats ?? 0) * (t.price ?? 0)).toLocaleString()}</Text>
              </View>
            </View>
          ))
        )}
      </View>

      <Pressable
        onPress={() => router.push("/driver/trip-report" as any)}
        style={({ pressed }) => [styles.actionBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1, justifyContent: "center" }]}
      >
        <Feather name="bar-chart-2" size={18} color="#fff" />
        <Text style={styles.actionBtnText}>Open Detailed Trip Report</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tabHeader: { paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1 },
  pageTitle: { fontSize: 26, fontWeight: "800", marginBottom: 12 },
  tabScroll: { flexGrow: 0 },
  tabBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, marginRight: 8,
    backgroundColor: "transparent", borderWidth: 1, borderColor: "transparent",
  },
  tabBtnText: { fontSize: 13, fontWeight: "700" },
  tabCount: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, minWidth: 20, alignItems: "center" },
  routeBanner: {
    borderRadius: 20, padding: 20, flexDirection: "row",
    justifyContent: "space-between", alignItems: "center", marginBottom: 12,
  },
  routeLabel: { color: "rgba(255,255,255,0.75)", fontSize: 10, fontWeight: "700", textTransform: "uppercase", letterSpacing: 1 },
  routeName: { color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 4 },
  liveRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#4ade80" },
  liveText: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "600" },
  occupancyBadge: { alignItems: "center" },
  occupancyNum: { color: "#fff", fontSize: 36, fontWeight: "900" },
  occupancyLabel: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontWeight: "600", textTransform: "uppercase" },
  metaRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-around", borderRadius: 16, padding: 14, marginBottom: 12, gap: 8 },
  metaBlock: { alignItems: "center", gap: 3 },
  metaLabel: { fontSize: 10, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  metaValue: { fontSize: 15, fontWeight: "800" },
  dividerV: { width: 1, height: 36 },
  seatMapCard: { borderRadius: 20, padding: 20, marginBottom: 12 },
  seatMapHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  legend: { flexDirection: "row", gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  legendText: { fontSize: 11, fontWeight: "600" },
  busShell: { borderRadius: 24, borderWidth: 4, padding: 16, alignSelf: "center", width: "100%", maxWidth: 300 },
  driverArea: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 12, marginBottom: 12, borderBottomWidth: 1 },
  steeringBox: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  driverBox: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  seatsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  seat: { width: 52, height: 52, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, gap: 1 },
  seatNum: { fontSize: 13, fontWeight: "800" },
  seatName: { fontSize: 8, fontWeight: "700", color: "rgba(255,255,255,0.9)" },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  card: { borderRadius: 20, padding: 20, marginBottom: 12 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  countBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  countBadgeText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  riderRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  riderAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  riderAvatarText: { fontSize: 15, fontWeight: "800" },
  riderName: { fontSize: 14, fontWeight: "700" },
  riderSub: { fontSize: 12, marginTop: 2 },
  payBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, borderWidth: 1 },
  emptyCard: { borderRadius: 20, padding: 32, alignItems: "center", gap: 12, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: "800" },
  emptySub: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  emptyText: { textAlign: "center", paddingVertical: 16, fontSize: 14 },
  emptyBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 4 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 16, borderRadius: 16, justifyContent: "center" },
  actionBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  actionBtnOutline: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 14, borderRadius: 16, borderWidth: 1.5, justifyContent: "center", marginTop: -2 },
  actionBtnOutlineText: { fontSize: 16, fontWeight: "700" },
  tripCard: { borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1 },
  tripCardTop: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 },
  tripCardRoute: { fontSize: 15, fontWeight: "700" },
  tripCardCities: { fontSize: 12, marginTop: 2 },
  tripCardMeta: { flexDirection: "row", gap: 14, marginBottom: 8 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaItemText: { fontSize: 12, fontWeight: "500" },
  miniBar: { height: 6, borderRadius: 999, overflow: "hidden" },
  miniBarFill: { height: "100%", borderRadius: 999 },
  reportLink: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 10, marginTop: 10, borderTopWidth: 1 },
  statCard: { borderRadius: 16, padding: 16, gap: 8 },
  statIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 22, fontWeight: "900" },
  statLabel: { fontSize: 12, fontWeight: "500" },
  historyRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "flex-end" },
  modalSheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  modalHandle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: "800", marginBottom: 16 },
  modalContent: { alignItems: "center", gap: 10 },
  avatarCircle: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  riderNameLarge: { fontSize: 20, fontWeight: "800" },
  riderInfoRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 13, borderRadius: 12, width: "100%" },
  riderInfoText: { fontSize: 14, fontWeight: "600" },
  closeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 13, borderRadius: 14, borderWidth: 1.5 },
  closeBtnText: { fontSize: 15, fontWeight: "700" },
});

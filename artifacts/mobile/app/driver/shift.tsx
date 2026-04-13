import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type ShiftPeriod, useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";
import { api, type ApiRoute, type ApiShift, type ApiShiftRequest, type ApiShiftTemplate } from "@/lib/api";

const SHIFTS: { value: ShiftPeriod; label: string; labelAr: string; icon: "sun" | "sunset" | "moon" }[] = [
  { value: "morning", label: "Morning", labelAr: "صباحي", icon: "sun" },
  { value: "afternoon", label: "Afternoon", labelAr: "ظهر", icon: "sunset" },
  { value: "night", label: "Night", labelAr: "ليل", icon: "moon" },
];

const TRIPS_OPTIONS = [3, 4, 5, 6, 8, 10];
const SEATS_OPTIONS = [7, 10, 12, 14, 16];

export default function DriverShiftScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, updateShift, startShift, activeShiftId, clearEndedShift } = useDriver();

  // Clear the "shift ended externally" flag as soon as driver arrives here to take action
  useEffect(() => { clearEndedShift(); }, []);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  const [routes, setRoutes] = useState<ApiRoute[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [shiftRequests, setShiftRequests] = useState<ApiShiftRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [existingShift, setExistingShift] = useState<ApiShift | null>(null);
  const [checkingShift, setCheckingShift] = useState(true);

  const [selectedRoute, setSelectedRoute] = useState<ApiRoute | null>(null);
  const [selectedShift, setSelectedShift] = useState<ShiftPeriod>("morning");
  const [firstDeparture, setFirstDeparture] = useState("07:00");
  const [tripsPerDay, setTripsPerDay] = useState(5);
  const [totalSeats, setTotalSeats] = useState(14);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [templates, setTemplates] = useState<ApiShiftTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | null>(null);

  const [forceNewRequest, setForceNewRequest] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Route picker modal
  const [showRoutePicker, setShowRoutePicker] = useState(false);
  const [allRoutes, setAllRoutes] = useState<ApiRoute[]>([]);
  const [routePickerLoading, setRoutePickerLoading] = useState(false);
  const [startingShift, setStartingShift] = useState(false);

  const pendingRequest = shiftRequests.find(r => r.status === "pending");
  const approvedRequest = shiftRequests.find(r => r.status === "approved");
  const hasActiveRequest = !forceNewRequest && (!!pendingRequest || !!approvedRequest);

  useEffect(() => {
    api.trips.getRoutes()
      .then(data => { setRoutes(data); if (data.length > 0) setSelectedRoute(data[0]); })
      .catch(() => {})
      .finally(() => setLoadingRoutes(false));
  }, []);

  useEffect(() => {
    if (!selectedRoute) { setTemplates([]); setSelectedTemplateId(null); return; }
    api.shiftTemplates.getForRoute(selectedRoute.id)
      .then(data => {
        const active = data.filter(t => t.isActive);
        setTemplates(active);
        setSelectedTemplateId(active.length > 0 ? active[0].id : null);
      })
      .catch(() => { setTemplates([]); setSelectedTemplateId(null); });
  }, [selectedRoute?.id]);

  useEffect(() => {
    if (!driver?.dbId) { setLoadingRequests(false); return; }
    api.shiftRequests.getForDriver(driver.dbId)
      .then(setShiftRequests)
      .catch(() => {})
      .finally(() => setLoadingRequests(false));
  }, [driver?.dbId]);

  useEffect(() => {
    if (!driver?.dbId) { setCheckingShift(false); return; }
    api.shifts.getActive(driver.dbId)
      .then(({ shift }) => setExistingShift(shift))
      .catch(() => setExistingShift(null))
      .finally(() => setCheckingShift(false));
  }, [driver?.dbId]);

  async function handleSubmitRequest() {
    if (!driver?.dbId || !selectedRoute) return;
    setSubmitting(true);
    try {
      const res = await api.shiftRequests.submit({
        driverId: driver.dbId,
        routeId: selectedRoute.id,
        shiftPeriod: selectedShift,
        firstDeparture,
        tripsPerDay,
        totalSeats,
        notes: notes.trim() || undefined,
        shiftTemplateId: selectedTemplateId ?? undefined,
      });
      setShiftRequests(prev => [...prev, res.request]);
      setForceNewRequest(false);
      const tmpl = templates.find(t => t.id === selectedTemplateId);
      const msg = tmpl
        ? `Request submitted with template "${tmpl.name}". Admin will approve shortly.`
        : "Your shift request has been submitted. The admin will review and approve it shortly.";
      Alert.alert("Request Submitted!", msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to submit request";
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStartApprovedShift() {
    if (!approvedRequest) return;
    updateShift(approvedRequest.shiftPeriod as ShiftPeriod);
    // Cancel the approved request so it won't block future requests
    api.shiftRequests.cancel(approvedRequest.id).catch(() => {});
    // Create a brand new shift record (backend always inserts fresh)
    await startShift();
    router.replace("/driver");
  }

  async function handleResumeShift() {
    router.replace("/driver");
  }

  async function handleCancelRequest(requestId: number) {
    setCancelling(true);
    try {
      await api.shiftRequests.cancel(requestId);
      setShiftRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: "cancelled" } : r));
      setForceNewRequest(true);
    } catch {
      Alert.alert("Error", "Could not cancel request. Please try again.");
    } finally {
      setCancelling(false);
    }
  }

  async function openRoutePicker() {
    setShowRoutePicker(true);
    setRoutePickerLoading(true);
    try {
      const data = await api.trips.getAllRoutes();
      setAllRoutes(data);
    } catch {
      Alert.alert("Error", "Could not load routes. Please try again.");
      setShowRoutePicker(false);
    } finally {
      setRoutePickerLoading(false);
    }
  }

  async function handleSelectRoute(route: ApiRoute) {
    setShowRoutePicker(false);
    setStartingShift(true);
    try {
      // Cancel any existing pending/approved request first
      const activeReq = approvedRequest ?? pendingRequest;
      if (activeReq) {
        await api.shiftRequests.cancel(activeReq.id).catch(() => {});
      }
      // Create new shift directly for the chosen route
      await startShift(route.id);
      router.replace("/driver");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to start shift";
      Alert.alert("Error", msg);
    } finally {
      setStartingShift(false);
    }
  }

  function fmt12(t: string) {
    if (!t) return t;
    const [h, m] = t.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
  }

  if (checkingShift || loadingRequests) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad + 40, paddingHorizontal: 20 }}
      showsVerticalScrollIndicator={false}
    >
      <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
        <Feather name="arrow-left" size={22} color={colors.primary} />
      </Pressable>

      <Text style={[styles.title, { color: colors.primary }]}>Shift Requests</Text>
      <Text style={[styles.subtitle, { color: colors.secondary }]}>
        Submit a shift request to start working · طلب شيفت للعمل
      </Text>

      {/* Resume Active Shift Banner */}
      {existingShift && (
        <View style={[styles.banner, { backgroundColor: "#e8f4e8", borderColor: "#2e7d32" }]}>
          <View style={styles.bannerRow}>
            <View style={[styles.bannerIcon, { backgroundColor: "#2e7d32" }]}>
              <Feather name="refresh-cw" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerTitle, { color: "#2e7d32" }]}>Active Shift In Progress</Text>
              <Text style={[styles.bannerSub, { color: "#388e3c" }]}>
                You have an ongoing shift. Resume where you left off. · لديك شيفت نشط
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleResumeShift}
            style={({ pressed }) => [styles.bannerBtn, { backgroundColor: "#2e7d32", opacity: pressed ? 0.8 : 1 }]}
          >
            <Feather name="play" size={16} color="#fff" />
            <Text style={styles.bannerBtnText}>Resume Shift · استئناف</Text>
          </Pressable>
        </View>
      )}

      {/* Pending Request Banner */}
      {pendingRequest && !existingShift && !forceNewRequest && (
        <View style={[styles.banner, { backgroundColor: "#fef9ec", borderColor: "#d97706" }]}>
          <View style={styles.bannerRow}>
            <View style={[styles.bannerIcon, { backgroundColor: "#d97706" }]}>
              <Feather name="clock" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerTitle, { color: "#92400e" }]}>Awaiting Admin Approval</Text>
              <Text style={[styles.bannerSub, { color: "#b45309" }]}>
                {pendingRequest.routeName} · {pendingRequest.shiftPeriod} shift · {pendingRequest.tripsPerDay} trips
              </Text>
              <Text style={[styles.bannerSub, { color: "#b45309" }]}>
                First departure: {fmt12(pendingRequest.firstDeparture)} · بانتظار موافقة المشرف
              </Text>
            </View>
          </View>
          <View style={[styles.badgeRow]}>
            <View style={[styles.badge, { backgroundColor: "#fef3c7" }]}>
              <Feather name="loader" size={12} color="#d97706" />
              <Text style={[styles.badgeText, { color: "#92400e" }]}>Pending Review · قيد المراجعة</Text>
            </View>
          </View>
          <Pressable
            onPress={openRoutePicker}
            style={({ pressed }) => [styles.changeRouteBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Feather name="refresh-cw" size={14} color="#92400e" />
            <Text style={[styles.changeRouteBtnText, { color: "#92400e" }]}>
              Choose Different Route / New Shift · اختر مسارًا مختلفًا
            </Text>
          </Pressable>
        </View>
      )}

      {/* Approved Request Banner */}
      {approvedRequest && !existingShift && !forceNewRequest && (
        <View style={[styles.banner, { backgroundColor: "#e8f4e8", borderColor: "#2e7d32" }]}>
          <View style={styles.bannerRow}>
            <View style={[styles.bannerIcon, { backgroundColor: "#2e7d32" }]}>
              <Feather name="check-circle" size={18} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.bannerTitle, { color: "#2e7d32" }]}>Shift Request Approved!</Text>
              <Text style={[styles.bannerSub, { color: "#388e3c" }]}>
                {approvedRequest.routeName} · {approvedRequest.shiftPeriod} shift
              </Text>
              <Text style={[styles.bannerSub, { color: "#388e3c" }]}>
                {approvedRequest.tripsPerDay} trips assigned · First: {fmt12(approvedRequest.firstDeparture)}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleStartApprovedShift}
            style={({ pressed }) => [styles.bannerBtn, { backgroundColor: "#2e7d32", opacity: pressed ? 0.8 : 1 }]}
          >
            <Feather name="play" size={16} color="#fff" />
            <Text style={styles.bannerBtnText}>Start Shift · ابدأ الشيفت</Text>
          </Pressable>
          <Pressable
            onPress={openRoutePicker}
            style={({ pressed }) => [styles.changeRouteBtn, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Feather name="refresh-cw" size={14} color="#2e7d32" />
            <Text style={[styles.changeRouteBtnText, { color: "#2e7d32" }]}>
              Choose Different Route / New Shift · اختر مسارًا مختلفًا
            </Text>
          </Pressable>
        </View>
      )}

      {/* Request History */}
      {shiftRequests.length > 0 && (
        <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardHeaderIcon, { backgroundColor: "#e8f0fe" }]}>
              <Feather name="list" size={18} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Your Requests</Text>
              <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>{shiftRequests.length} total</Text>
            </View>
          </View>
          {shiftRequests.slice().reverse().map(r => (
            <View key={r.id} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.historyDot, {
                backgroundColor: r.status === "approved" ? "#2e7d32" : r.status === "pending" ? "#d97706" : "#dc2626"
              }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.historyRoute, { color: colors.foreground }]}>{r.routeName}</Text>
                <Text style={[styles.historySub, { color: colors.mutedForeground }]}>
                  {r.shiftPeriod} · {r.tripsPerDay} trips · First: {fmt12(r.firstDeparture)}
                </Text>
              </View>
              <View style={[styles.badge, {
                backgroundColor: r.status === "approved" ? "#e8f4e8" : r.status === "pending" ? "#fef3c7" : "#fef2f2"
              }]}>
                <Text style={[styles.badgeText, {
                  color: r.status === "approved" ? "#2e7d32" : r.status === "pending" ? "#92400e" : "#dc2626"
                }]}>
                  {r.status === "approved" ? "✓ Approved" : r.status === "pending" ? "⏳ Pending" : "✕ Rejected"}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* New Request Form */}
      {!hasActiveRequest && (
        <>
          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardHeaderIcon, { backgroundColor: "#e8f0fe" }]}>
                <Feather name="map" size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Select Route</Text>
                <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>اختر المسار</Text>
              </View>
            </View>
            {loadingRoutes ? (
              <ActivityIndicator color={colors.primary} />
            ) : routes.length === 0 ? (
              <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>No routes available. Contact admin.</Text>
            ) : (
              <View style={{ gap: 8 }}>
                {routes.map(r => {
                  const active = selectedRoute?.id === r.id;
                  return (
                    <Pressable
                      key={r.id}
                      onPress={() => setSelectedRoute(r)}
                      style={[styles.option, {
                        backgroundColor: active ? "#e8f0fe" : colors.surfaceContainerLow,
                        borderColor: active ? colors.primary : "transparent",
                      }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionLabel, { color: active ? colors.primary : colors.foreground }]}>
                          {r.name}
                        </Text>
                        <Text style={[styles.optionSub, { color: active ? "#4f5e82" : colors.mutedForeground }]}>
                          {r.fromCity} → {r.toCity} · {r.durationMinutes}min · EGP {r.price}
                        </Text>
                      </View>
                      {active && <Feather name="check-circle" size={18} color={colors.primary} />}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          {/* Template Picker Card */}
          {templates.length > 0 && (
            <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
              <View style={styles.cardHeader}>
                <View style={[styles.cardHeaderIcon, { backgroundColor: "#ede9fe" }]}>
                  <Feather name="layers" size={18} color="#6d28d9" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: colors.foreground }]}>Shift Template</Text>
                  <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>قالب الشيفت (جدول ثابت)</Text>
                </View>
              </View>

              <View style={{ gap: 8 }}>
                {/* No template option */}
                <Pressable
                  onPress={() => setSelectedTemplateId(null)}
                  style={[styles.option, {
                    backgroundColor: selectedTemplateId === null ? "#ede9fe" : colors.surfaceContainerLow,
                    borderColor: selectedTemplateId === null ? "#6d28d9" : "transparent",
                  }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optionLabel, { color: selectedTemplateId === null ? "#6d28d9" : colors.foreground }]}>
                      Custom Schedule
                    </Text>
                    <Text style={[styles.optionSub, { color: colors.mutedForeground }]}>
                      Use my own timing settings below
                    </Text>
                  </View>
                  {selectedTemplateId === null && <Feather name="check-circle" size={18} color="#6d28d9" />}
                </Pressable>
                {templates.map(t => {
                  const active = selectedTemplateId === t.id;
                  const totalTrips = t.systemCount * t.roundTripCount * 2;
                  return (
                    <Pressable
                      key={t.id}
                      onPress={() => setSelectedTemplateId(t.id)}
                      style={[styles.option, {
                        backgroundColor: active ? "#ede9fe" : colors.surfaceContainerLow,
                        borderColor: active ? "#6d28d9" : "transparent",
                      }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionLabel, { color: active ? "#6d28d9" : colors.foreground }]}>
                          {t.name}
                        </Text>
                        <Text style={[styles.optionSub, { color: colors.mutedForeground }]}>
                          {t.shiftPeriod} · {totalTrips} trips · First: {t.firstDepartureTime} · {t.totalSeats} seats
                        </Text>
                      </View>
                      {active && <Feather name="check-circle" size={18} color="#6d28d9" />}
                    </Pressable>
                  );
                })}
              </View>

              {selectedTemplateId && (
                <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#ede9fe", marginTop: 4 }}>
                  <Text style={{ fontSize: 12, color: "#6d28d9", fontWeight: "600" }}>
                    ✓ Template applied — admin will use this timing plan when approving your request.
                  </Text>
                </View>
              )}
            </View>
          )}

          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardHeaderIcon, { backgroundColor: colors.secondaryContainer }]}>
                <Feather name="clock" size={18} color={colors.secondary} />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Shift Period</Text>
                <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>الفترة الزمنية</Text>
              </View>
            </View>
            <View style={{ gap: 8 }}>
              {SHIFTS.map(s => {
                const active = selectedShift === s.value;
                return (
                  <Pressable
                    key={s.value}
                    onPress={() => setSelectedShift(s.value)}
                    style={[styles.option, {
                      backgroundColor: active ? "#e8f0fe" : colors.surfaceContainerLow,
                      borderColor: active ? colors.primary : "transparent",
                    }]}
                  >
                    <Feather name={s.icon} size={20} color={active ? colors.primary : colors.mutedForeground} />
                    <Text style={[styles.optionLabel, { color: active ? colors.primary : colors.foreground }]}>
                      {s.label} ({s.labelAr})
                    </Text>
                    {active && <Feather name="check-circle" size={18} color={colors.primary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardHeaderIcon, { backgroundColor: "#e8f0fe" }]}>
                <Feather name="settings" size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Schedule Details</Text>
                <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>تفاصيل الجدول</Text>
              </View>
            </View>

            <View>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>First Departure (HH:MM)</Text>
              <TextInput
                value={firstDeparture}
                onChangeText={setFirstDeparture}
                placeholder="07:00"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="numbers-and-punctuation"
                style={[styles.textInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.surfaceContainerLow }]}
              />
            </View>

            <View>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Trips Per Day</Text>
              <View style={styles.chipRow}>
                {TRIPS_OPTIONS.map(n => (
                  <Pressable
                    key={n}
                    onPress={() => setTripsPerDay(n)}
                    style={[styles.chip, {
                      backgroundColor: tripsPerDay === n ? colors.primary : colors.surfaceContainerLow,
                    }]}
                  >
                    <Text style={[styles.chipText, { color: tripsPerDay === n ? "#fff" : colors.foreground }]}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Seats Per Trip</Text>
              <View style={styles.chipRow}>
                {SEATS_OPTIONS.map(n => (
                  <Pressable
                    key={n}
                    onPress={() => setTotalSeats(n)}
                    style={[styles.chip, {
                      backgroundColor: totalSeats === n ? colors.primary : colors.surfaceContainerLow,
                    }]}
                  >
                    <Text style={[styles.chipText, { color: totalSeats === n ? "#fff" : colors.foreground }]}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Notes (optional)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Any notes for the admin..."
                placeholderTextColor={colors.mutedForeground}
                multiline
                numberOfLines={3}
                style={[styles.textInput, styles.textArea, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.surfaceContainerLow }]}
              />
            </View>
          </View>

          <Pressable
            onPress={handleSubmitRequest}
            disabled={submitting || !selectedRoute}
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: colors.primary, opacity: pressed || submitting || !selectedRoute ? 0.7 : 1 }
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Feather name="send" size={20} color="#fff" />
            )}
            <View>
              <Text style={styles.submitBtnTitle}>{submitting ? "Submitting..." : "Submit Shift Request"}</Text>
              <Text style={styles.submitBtnSub}>تقديم طلب شيفت</Text>
            </View>
          </Pressable>
        </>
      )}
    </ScrollView>

    {/* Starting shift overlay - absolute positioned inside the wrapping View */}

    {startingShift && (
      <View style={{
        position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center",
      }}>
        <View style={{ backgroundColor: "#fff", borderRadius: 20, padding: 32, alignItems: "center", gap: 16 }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ fontSize: 16, fontWeight: "700", color: colors.primary }}>Starting your shift...</Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground }}>جارٍ بدء الشيفت</Text>
        </View>
      </View>
    )}

    {/* Route Picker Modal */}
    <Modal
      visible={showRoutePicker}
      animationType="slide"
      transparent
      onRequestClose={() => setShowRoutePicker(false)}
    >
      <Pressable
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.4)" }}
        onPress={() => setShowRoutePicker(false)}
      />
      <View style={{
        position: "absolute", bottom: 0, left: 0, right: 0,
        backgroundColor: colors.background,
        borderTopLeftRadius: 28, borderTopRightRadius: 28,
        paddingBottom: insets.bottom + 24,
        maxHeight: "80%",
      }}>
        {/* Handle */}
        <View style={{ alignItems: "center", paddingTop: 12, paddingBottom: 8 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
        </View>

        {/* Header */}
        <View style={{ paddingHorizontal: 24, paddingBottom: 16, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "#e8f0fe", alignItems: "center", justifyContent: "center" }}>
            <Feather name="map" size={20} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", color: colors.foreground }}>
              Choose a Route
            </Text>
            <Text style={{ fontSize: 13, color: colors.mutedForeground }}>
              اختر المسار — Your new shift will start immediately
            </Text>
          </View>
          <Pressable onPress={() => setShowRoutePicker(false)} hitSlop={12}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </Pressable>
        </View>

        <View style={{ height: 1, backgroundColor: colors.border, marginHorizontal: 24, marginBottom: 12 }} />

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8, gap: 10 }} showsVerticalScrollIndicator={false}>
          {routePickerLoading ? (
            <View style={{ padding: 40, alignItems: "center" }}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>Loading routes...</Text>
            </View>
          ) : allRoutes.length === 0 ? (
            <View style={{ padding: 40, alignItems: "center" }}>
              <Feather name="alert-circle" size={36} color={colors.mutedForeground} />
              <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14, textAlign: "center" }}>
                No routes available. Contact admin to add routes.
              </Text>
            </View>
          ) : (
            allRoutes.map(route => (
              <Pressable
                key={route.id}
                onPress={() => handleSelectRoute(route)}
                style={({ pressed }) => [{
                  backgroundColor: pressed ? "#e8f0fe" : colors.surfaceContainerLowest,
                  borderRadius: 16, padding: 16, borderWidth: 1.5,
                  borderColor: pressed ? colors.primary : colors.border,
                  flexDirection: "row", alignItems: "center", gap: 14,
                }]}
              >
                <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: "#f0f4ff", alignItems: "center", justifyContent: "center" }}>
                  <Feather name="navigation" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: "800", color: colors.foreground }}>{route.name}</Text>
                  <Text style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 2 }}>
                    {route.fromCity} → {route.toCity}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 1 }}>
                    {route.durationMinutes} min · EGP {route.price}
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
              </Pressable>
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  backBtn: { marginBottom: 20 },
  title: { fontSize: 32, fontWeight: "800", lineHeight: 38, marginBottom: 8 },
  subtitle: { fontSize: 15, fontWeight: "500", marginBottom: 20, lineHeight: 20 },

  banner: {
    borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1.5, gap: 14,
  },
  bannerRow: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  bannerIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  bannerTitle: { fontSize: 16, fontWeight: "800", marginBottom: 4 },
  bannerSub: { fontSize: 13, fontWeight: "500", lineHeight: 18 },
  changeRouteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.12)",
    marginTop: 4,
  },
  changeRouteBtnText: { fontSize: 13, fontWeight: "600" },
  bannerBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 14, borderRadius: 14,
  },
  bannerBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: "700" },

  card: { borderRadius: 20, padding: 20, marginBottom: 16, gap: 14 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 14 },
  cardHeaderIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  cardSub: { fontSize: 13, fontWeight: "400", marginTop: 2 },

  historyRow: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1,
  },
  historyDot: { width: 10, height: 10, borderRadius: 5 },
  historyRoute: { fontSize: 14, fontWeight: "700" },
  historySub: { fontSize: 12, fontWeight: "400", marginTop: 2 },

  option: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1.5,
  },
  optionLabel: { fontSize: 14, fontWeight: "700" },
  optionSub: { fontSize: 12, fontWeight: "400", marginTop: 2 },

  fieldLabel: { fontSize: 12, fontWeight: "600", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  textInput: {
    borderWidth: 1.5, borderRadius: 12, padding: 14, fontSize: 15, fontWeight: "500",
  },
  textArea: { height: 80, textAlignVertical: "top" },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, minWidth: 44, alignItems: "center",
  },
  chipText: { fontSize: 14, fontWeight: "700" },

  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 14, paddingVertical: 22, borderRadius: 20, marginTop: 8,
  },
  submitBtnTitle: { color: "#fff", fontSize: 20, fontWeight: "800" },
  submitBtnSub: { color: "rgba(255,255,255,0.8)", fontSize: 15, fontWeight: "600" },
});

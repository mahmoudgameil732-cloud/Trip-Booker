import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type ShiftPeriod, useDriver } from "@/context/DriverContext";
import { useColors } from "@/hooks/useColors";
import { api, type ApiRoute, type ApiShift, type ApiShiftRequest, type ApiRouteSystem } from "@/lib/api";

const SHIFT_TYPES: { value: "morning" | "evening"; label: string; labelAr: string; icon: "sun" | "sunset"; color: string; bg: string }[] = [
  { value: "morning", label: "Morning", labelAr: "صباحي", icon: "sun", color: "#b45309", bg: "#fffbeb" },
  { value: "evening", label: "Evening", labelAr: "مسائي", icon: "sunset", color: "#1d4ed8", bg: "#eff6ff" },
];

function fmt12(t: string) {
  if (!t) return t;
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export default function DriverShiftScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { driver, updateShift, startShift, activeShiftId, clearEndedShift } = useDriver();

  useEffect(() => { clearEndedShift(); }, []);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom || 24;

  // ── Data states ────────────────────────────────────────────────────────
  const [routes, setRoutes] = useState<ApiRoute[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [shiftRequests, setShiftRequests] = useState<ApiShiftRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [existingShift, setExistingShift] = useState<ApiShift | null>(null);
  const [checkingShift, setCheckingShift] = useState(true);

  // ── Wizard state ────────────────────────────────────────────────────────
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2>(0);
  const [selectedRoute, setSelectedRoute] = useState<ApiRoute | null>(null);
  const [selectedShiftType, setSelectedShiftType] = useState<"morning" | "evening">("morning");
  const [systems, setSystems] = useState<ApiRouteSystem[]>([]);
  const [systemsLoading, setSystemsLoading] = useState(false);
  const [selectedSystem, setSelectedSystem] = useState<ApiRouteSystem | null>(null);

  // ── Action states ──────────────────────────────────────────────────────
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [forceNewRequest, setForceNewRequest] = useState(false);

  const pendingRequest = shiftRequests.find(r => r.status === "pending");
  const approvedRequest = shiftRequests.find(r => r.status === "approved");
  const hasActiveRequest = !forceNewRequest && (!!pendingRequest || !!approvedRequest);

  // ── Load initial data ─────────────────────────────────────────────────
  useEffect(() => {
    api.trips.getRoutes()
      .then(data => { setRoutes(data); })
      .catch(() => {})
      .finally(() => setLoadingRoutes(false));
  }, []);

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

  // ── Wizard step 2: load systems ─────────────────────────────────────
  async function loadSystems(routeId: number, shiftType: string) {
    setSystemsLoading(true);
    setSystems([]);
    setSelectedSystem(null);
    try {
      const data = await api.routeSystems.getByRoute(routeId, shiftType);
      const active = data.filter(s => s.isActive);
      setSystems(active);
    } catch {
      setSystems([]);
    } finally {
      setSystemsLoading(false);
    }
  }

  // ── Wizard navigation ───────────────────────────────────────────────
  function goToStep1(route: ApiRoute) {
    setSelectedRoute(route);
    setWizardStep(1);
  }

  function goToStep2(shiftType: "morning" | "evening") {
    setSelectedShiftType(shiftType);
    if (selectedRoute) {
      loadSystems(selectedRoute.id, shiftType);
    }
    setWizardStep(2);
  }

  function goBack() {
    if (wizardStep === 2) {
      setWizardStep(1);
      setSystems([]);
      setSelectedSystem(null);
    } else if (wizardStep === 1) {
      setWizardStep(0);
    }
  }

  // ── Submit shift request ────────────────────────────────────────────
  async function handleSubmitRequest() {
    if (!driver?.dbId || !selectedRoute || !selectedSystem) return;
    setSubmitting(true);
    try {
      const shiftPeriod: ShiftPeriod = selectedShiftType === "morning" ? "morning" : "afternoon";
      const res = await api.shiftRequests.submit({
        driverId: driver.dbId,
        routeId: selectedRoute.id,
        systemId: selectedSystem.id,
        shiftPeriod,
        firstDeparture: selectedSystem.departureTime,
        tripsPerDay: 5,
        totalSeats: 14,
      });
      setShiftRequests(prev => [...prev, res.request]);
      setForceNewRequest(false);
      setWizardStep(0);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to submit request";
      const { Alert } = await import("react-native");
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  // ── Start / Resume / Cancel ─────────────────────────────────────────
  async function handleStartApprovedShift() {
    if (!approvedRequest) return;
    updateShift(approvedRequest.shiftPeriod as ShiftPeriod);
    api.shiftRequests.cancel(approvedRequest.id).catch(() => {});
    await startShift(approvedRequest.routeId);
    router.replace("/driver");
  }

  function handleResumeShift() {
    router.replace("/driver");
  }

  async function handleCancelRequest(requestId: number) {
    setCancelling(true);
    try {
      await api.shiftRequests.cancel(requestId);
      setShiftRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: "rejected" } : r));
      setForceNewRequest(true);
    } catch {
      const { Alert } = await import("react-native");
      Alert.alert("Error", "Could not cancel request. Please try again.");
    } finally {
      setCancelling(false);
    }
  }

  // ── Loading guard ───────────────────────────────────────────────────
  if (checkingShift || loadingRequests) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // ── Wizard step helpers ─────────────────────────────────────────────
  const shiftTypeConfig = SHIFT_TYPES.find(s => s.value === selectedShiftType) ?? SHIFT_TYPES[0];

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

        <Text style={[styles.title, { color: colors.primary }]}>Shift Request</Text>
        <Text style={[styles.subtitle, { color: colors.secondary }]}>
          Submit a shift request to start working · طلب شيفت للعمل
        </Text>

        {/* ── Active Shift Banner ──────────────────────────────────────── */}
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

        {/* ── Pending Request Banner ───────────────────────────────────── */}
        {pendingRequest && !existingShift && !forceNewRequest && (
          <View style={[styles.banner, { backgroundColor: "#fef9ec", borderColor: "#d97706" }]}>
            <View style={styles.bannerRow}>
              <View style={[styles.bannerIcon, { backgroundColor: "#d97706" }]}>
                <Feather name="clock" size={18} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.bannerTitle, { color: "#92400e" }]}>Awaiting Admin Approval</Text>
                <Text style={[styles.bannerSub, { color: "#b45309" }]}>
                  {pendingRequest.routeName} · {pendingRequest.shiftPeriod} shift
                </Text>
                <Text style={[styles.bannerSub, { color: "#b45309" }]}>
                  First departure: {fmt12(pendingRequest.firstDeparture)} · بانتظار موافقة المشرف
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              <View style={[styles.badge, { backgroundColor: "#fef3c7", flex: 1 }]}>
                <Feather name="loader" size={12} color="#d97706" />
                <Text style={[styles.badgeText, { color: "#92400e" }]}>Pending Review · قيد المراجعة</Text>
              </View>
            </View>
            <Pressable
              onPress={() => handleCancelRequest(pendingRequest.id)}
              disabled={cancelling}
              style={({ pressed }) => [styles.cancelBtn, { opacity: pressed || cancelling ? 0.6 : 1 }]}
            >
              <Feather name="x-circle" size={14} color="#92400e" />
              <Text style={[styles.cancelBtnText, { color: "#92400e" }]}>
                {cancelling ? "Cancelling..." : "Cancel & Submit New Request · إلغاء"}
              </Text>
            </Pressable>
          </View>
        )}

        {/* ── Approved Request Banner ──────────────────────────────────── */}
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
                  First departure: {fmt12(approvedRequest.firstDeparture)} · تمت الموافقة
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
              onPress={() => handleCancelRequest(approvedRequest.id)}
              disabled={cancelling}
              style={({ pressed }) => [styles.cancelBtn, { opacity: pressed || cancelling ? 0.6 : 1 }]}
            >
              <Feather name="x-circle" size={14} color="#2e7d32" />
              <Text style={[styles.cancelBtnText, { color: "#2e7d32" }]}>
                {cancelling ? "Cancelling..." : "Decline & Choose Different · رفض"}
              </Text>
            </Pressable>
          </View>
        )}

        {/* ── Request History ──────────────────────────────────────────── */}
        {shiftRequests.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardHeaderIcon, { backgroundColor: "#e8f0fe" }]}>
                <Feather name="list" size={18} color={colors.primary} />
              </View>
              <View>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>Your Requests</Text>
                <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>{shiftRequests.length} total · سجل الطلبات</Text>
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
                    {r.shiftPeriod} · First: {fmt12(r.firstDeparture)}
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

        {/* ── 3-Step Wizard ────────────────────────────────────────────── */}
        {!hasActiveRequest && (
          <>
            {/* Step indicator */}
            <View style={styles.stepIndicator}>
              {[0, 1, 2].map(step => (
                <View key={step} style={styles.stepRow}>
                  <View style={[styles.stepDot, {
                    backgroundColor: step <= wizardStep ? colors.primary : colors.border,
                  }]}>
                    {step < wizardStep ? (
                      <Feather name="check" size={12} color="#fff" />
                    ) : (
                      <Text style={{ color: step <= wizardStep ? "#fff" : colors.mutedForeground, fontSize: 11, fontWeight: "700" }}>
                        {step + 1}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.stepLabel, { color: step <= wizardStep ? colors.primary : colors.mutedForeground }]}>
                    {step === 0 ? "Route" : step === 1 ? "Shift Type" : "System"}
                  </Text>
                  {step < 2 && (
                    <View style={[styles.stepLine, { backgroundColor: step < wizardStep ? colors.primary : colors.border }]} />
                  )}
                </View>
              ))}
            </View>

            {/* ── Step 0: Route Selection ─────────────────────────────── */}
            {wizardStep === 0 && (
              <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.cardHeaderIcon, { backgroundColor: "#e8f0fe" }]}>
                    <Feather name="map" size={18} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={[styles.cardTitle, { color: colors.foreground }]}>Select Route</Text>
                    <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>اختر المسار الذي ستعمل عليه</Text>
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
                          onPress={() => goToStep1(r)}
                          style={({ pressed }) => [styles.option, {
                            backgroundColor: pressed ? "#e8f0fe" : active ? "#e8f0fe" : colors.surfaceContainerLow,
                            borderColor: active ? colors.primary : "transparent",
                          }]}
                        >
                          <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: "#f0f4ff", alignItems: "center", justifyContent: "center" }}>
                            <Feather name="navigation" size={18} color={colors.primary} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.optionLabel, { color: colors.foreground }]}>{r.name}</Text>
                            <Text style={[styles.optionSub, { color: colors.mutedForeground }]}>
                              {r.fromCity} → {r.toCity} · {r.durationMinutes} min · EGP {r.price}
                            </Text>
                          </View>
                          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            )}

            {/* ── Step 1: Shift Type ──────────────────────────────────── */}
            {wizardStep === 1 && selectedRoute && (
              <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.cardHeaderIcon, { backgroundColor: "#fff7ed" }]}>
                    <Feather name="clock" size={18} color="#ea580c" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: colors.foreground }]}>Shift Type</Text>
                    <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>{selectedRoute.name} · نوع الشيفت</Text>
                  </View>
                </View>

                <View style={{ gap: 10 }}>
                  {SHIFT_TYPES.map(s => (
                    <Pressable
                      key={s.value}
                      onPress={() => goToStep2(s.value)}
                      style={({ pressed }) => [styles.option, {
                        backgroundColor: pressed ? s.bg : colors.surfaceContainerLow,
                        borderColor: pressed ? s.color : "transparent",
                        paddingVertical: 18,
                      }]}
                    >
                      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: s.bg, alignItems: "center", justifyContent: "center" }}>
                        <Feather name={s.icon} size={22} color={s.color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionLabel, { color: colors.foreground, fontSize: 16 }]}>
                          {s.label} ({s.labelAr})
                        </Text>
                        <Text style={[styles.optionSub, { color: colors.mutedForeground }]}>
                          {s.value === "morning" ? "Early hours shifts · الفترة الصباحية" : "Afternoon & evening shifts · الفترة المسائية"}
                        </Text>
                      </View>
                      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
                    </Pressable>
                  ))}
                </View>

                <Pressable onPress={goBack} style={[styles.backStepBtn, { borderColor: colors.border }]}>
                  <Feather name="arrow-left" size={16} color={colors.mutedForeground} />
                  <Text style={[styles.backStepText, { color: colors.mutedForeground }]}>Back to Route Selection</Text>
                </Pressable>
              </View>
            )}

            {/* ── Step 2: System Selection ─────────────────────────────── */}
            {wizardStep === 2 && selectedRoute && (
              <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest }]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.cardHeaderIcon, { backgroundColor: shiftTypeConfig.bg }]}>
                    <Feather name={shiftTypeConfig.icon} size={18} color={shiftTypeConfig.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: colors.foreground }]}>Select System</Text>
                    <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>
                      {selectedRoute.name} · {shiftTypeConfig.label} · اختر النظام
                    </Text>
                  </View>
                </View>

                {systemsLoading ? (
                  <View style={{ padding: 24, alignItems: "center" }}>
                    <ActivityIndicator color={colors.primary} />
                    <Text style={{ marginTop: 8, color: colors.mutedForeground, fontSize: 13 }}>Loading systems...</Text>
                  </View>
                ) : systems.length === 0 ? (
                  <View style={{ padding: 16, backgroundColor: "#fef9ec", borderRadius: 12, gap: 8 }}>
                    <Feather name="alert-circle" size={20} color="#d97706" />
                    <Text style={{ color: "#92400e", fontSize: 14, fontWeight: "600" }}>
                      No {shiftTypeConfig.label.toLowerCase()} systems available for this route
                    </Text>
                    <Text style={{ color: "#b45309", fontSize: 13 }}>
                      The admin has not configured {shiftTypeConfig.label.toLowerCase()} systems yet.
                      Please contact your admin or choose a different shift type.
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>
                    {systems.map(s => {
                      const active = selectedSystem?.id === s.id;
                      return (
                        <Pressable
                          key={s.id}
                          onPress={() => setSelectedSystem(s)}
                          style={[styles.option, {
                            backgroundColor: active ? shiftTypeConfig.bg : colors.surfaceContainerLow,
                            borderColor: active ? shiftTypeConfig.color : "transparent",
                          }]}
                        >
                          <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: shiftTypeConfig.bg, alignItems: "center", justifyContent: "center" }}>
                            <Text style={{ fontSize: 18, fontWeight: "800", color: shiftTypeConfig.color }}>
                              {s.name.charAt(0).toUpperCase()}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.optionLabel, { color: active ? shiftTypeConfig.color : colors.foreground }]}>
                              {s.name}
                            </Text>
                            <Text style={[styles.optionSub, { color: colors.mutedForeground }]}>
                              Departure: {fmt12(s.departureTime)}
                            </Text>
                          </View>
                          {active && <Feather name="check-circle" size={18} color={shiftTypeConfig.color} />}
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {/* Selected system preview */}
                {selectedSystem && (
                  <View style={{ backgroundColor: shiftTypeConfig.bg, borderRadius: 12, padding: 14, gap: 6 }}>
                    <Text style={{ fontSize: 12, fontWeight: "700", color: shiftTypeConfig.color, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      Selected System
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: colors.foreground }}>{selectedSystem.name}</Text>
                    <Text style={{ fontSize: 13, color: colors.mutedForeground }}>
                      Route: {selectedRoute.name} · Departure: {fmt12(selectedSystem.departureTime)}
                    </Text>
                  </View>
                )}

                {/* Submit button */}
                <Pressable
                  onPress={handleSubmitRequest}
                  disabled={submitting || !selectedSystem}
                  style={({ pressed }) => [
                    styles.submitBtn,
                    { backgroundColor: colors.primary, opacity: pressed || submitting || !selectedSystem ? 0.65 : 1 }
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Feather name="send" size={20} color="#fff" />
                  )}
                  <View>
                    <Text style={styles.submitBtnTitle}>{submitting ? "Submitting..." : "Submit Shift Request"}</Text>
                    <Text style={styles.submitBtnSub}>تقديم طلب شيفت — pending admin approval</Text>
                  </View>
                </Pressable>

                <Pressable onPress={goBack} style={[styles.backStepBtn, { borderColor: colors.border }]}>
                  <Feather name="arrow-left" size={16} color={colors.mutedForeground} />
                  <Text style={[styles.backStepText, { color: colors.mutedForeground }]}>Back to Shift Type</Text>
                </Pressable>
              </View>
            )}
          </>
        )}
      </ScrollView>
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
  bannerBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, paddingVertical: 14, borderRadius: 14,
  },
  bannerBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  cancelBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 7, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10,
    borderWidth: 1, borderColor: "rgba(0,0,0,0.12)", marginTop: 4,
  },
  cancelBtnText: { fontSize: 13, fontWeight: "600" },
  badge: {
    flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 20,
  },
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

  stepIndicator: { flexDirection: "row", alignItems: "center", marginBottom: 16, paddingHorizontal: 4 },
  stepRow: { flexDirection: "row", alignItems: "center", flex: 1 },
  stepDot: {
    width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center",
  },
  stepLabel: { fontSize: 11, fontWeight: "600", marginLeft: 6, marginRight: 4 },
  stepLine: { flex: 1, height: 2, borderRadius: 1, marginHorizontal: 6 },

  option: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, borderWidth: 1.5,
  },
  optionLabel: { fontSize: 14, fontWeight: "700" },
  optionSub: { fontSize: 12, fontWeight: "400", marginTop: 2 },

  backStepBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, paddingVertical: 12, borderRadius: 12, borderWidth: 1,
  },
  backStepText: { fontSize: 13, fontWeight: "600" },

  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 14, paddingVertical: 20, borderRadius: 18, marginTop: 4,
  },
  submitBtnTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  submitBtnSub: { color: "rgba(255,255,255,0.8)", fontSize: 12, fontWeight: "500", marginTop: 2 },
});

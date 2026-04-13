import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useBookings, Booking } from "@/context/BookingContext";
import { useNotifications } from "@/context/NotificationContext";
import { api, type ApiTrip } from "@/lib/api";

const PAYMENT_METHODS = [
  { id: "card", label: "Credit / Debit Card", icon: "credit-card" as const, last4: "4242" },
  { id: "vodafone", label: "Vodafone Cash", icon: "smartphone" as const },
  { id: "instapay", label: "InstaPay", icon: "zap" as const },
  { id: "cash", label: "Pay on Bus", icon: "dollar-sign" as const },
];

export default function PaymentScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tripId, seats, passengers } = useLocalSearchParams<{
    tripId: string;
    seats: string;
    passengers: string;
  }>();

  const { user } = useAuth();
  const { addBooking } = useBookings();
  const { addNotification } = useNotifications();

  const [trip, setTrip] = useState<ApiTrip | null>(null);
  const [tripLoading, setTripLoading] = useState(true);

  useEffect(() => {
    if (!tripId) { setTripLoading(false); return; }
    api.trips.getById(parseInt(tripId, 10))
      .then(setTrip)
      .catch(() => {})
      .finally(() => setTripLoading(false));
  }, [tripId]);

  const selectedSeats = seats?.split(",").filter(Boolean) ?? [];
  const seatNumbers = selectedSeats.map(Number).filter(Boolean);
  const numPassengers = parseInt(passengers ?? "1", 10);
  const price = trip?.price ?? 0;
  const total = price * numPassengers;

  const [selectedMethod, setSelectedMethod] = useState("card");
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [loading, setLoading] = useState(false);

  const VALID_PROMO = "WEEKEND20";
  const discount = promoApplied ? Math.round((total + 5) * 0.2) : 0;
  const finalTotal = total + 5 - discount;

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const applyPromo = () => {
    if (promoCode.trim().toUpperCase() === VALID_PROMO) {
      setPromoApplied(true);
      setPromoError("");
    } else {
      setPromoError("Invalid promo code. Try WEEKEND20.");
      setPromoApplied(false);
    }
  };

  const handlePay = async () => {
    if (!trip || !tripId) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setLoading(true);

    try {
      const riderId = user?.id;
      if (!riderId) throw new Error("Not logged in");

      const methodMap: Record<string, string> = {
        "card": "visa",
        "cash": "cash",
        "vodafone": "vodafone_cash",
        "instapay": "instapay",
      };
      const dbPaymentMethod = methodMap[selectedMethod] ?? selectedMethod;

      const dbBooking = await api.bookings.create({
        riderId,
        tripId: parseInt(tripId, 10),
        seats: numPassengers,
        seatNumbers,
        totalPrice: finalTotal,
        paymentMethod: dbPaymentMethod,
        paymentStatus: "paid",
      });

      const bookingRef = dbBooking.booking?.bookingCode ?? `MUA-${Date.now().toString().slice(-6)}`;
      const h = Math.floor((trip.durationMinutes ?? 0) / 60);
      const m = (trip.durationMinutes ?? 0) % 60;
      const duration = h > 0 ? `${h}h ${m > 0 ? m + "m" : ""}`.trim() : `${m}m`;

      const localBooking: Booking = {
        id: String(dbBooking.booking?.id ?? Date.now()),
        bookingRef,
        trip: {
          id: trip.id,
          from: trip.fromCity,
          to: trip.toCity,
          departureTime: trip.departureTime,
          arrivalTime: trip.arrivalTime ?? "",
          duration,
          operator: trip.routeName,
          busType: "Microbus",
          price: trip.price,
          seatsAvailable: (trip.totalSeats ?? 14) - (trip.bookedSeats ?? 0),
          amenities: [],
          rating: 4.5,
          date: new Date().toISOString().slice(0, 10),
          vehicleLabel: trip.vehicleLabel,
          shiftPeriod: trip.shiftPeriod,
          direction: trip.direction,
          loadingMinutes: trip.loadingMinutes,
          durationMinutes: trip.durationMinutes,
          driverName: trip.driverName ?? null,
          vehicleNumber: trip.vehicleNumber ?? null,
        },
        seats: selectedSeats,
        passengers: numPassengers,
        totalPrice: finalTotal,
        paymentMethod: selectedMethod,
        status: "upcoming",
        bookedAt: new Date().toISOString(),
        passengerName: user?.name ?? "Rider",
        passengerPhone: user?.phone ?? "",
      };

      await addBooking(localBooking);
      await addNotification({
        title: "Booking Confirmed!",
        message: `Your trip from ${trip.fromCity} to ${trip.toCity} has been booked. Ref: ${bookingRef}`,
        type: "booking",
        read: false,
      });

      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      router.replace({
        pathname: "/booking-confirmation",
        params: { bookingId: localBooking.id },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Payment failed";
      await addNotification({
        title: "Payment Failed",
        message: msg,
        type: "booking",
        read: false,
      });
    } finally {
      setLoading(false);
    }
  };

  if (tripLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.mutedForeground, fontSize: 14 }}>Loading trip info…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.surfaceContainerLow }]}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Payment</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 120 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Order Summary */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Order Summary</Text>

          <View style={styles.summaryRow}>
            <View style={styles.summaryLeft}>
              <Text style={[styles.routeLabel, { color: colors.foreground }]}>
                {trip?.fromCity ?? "—"} → {trip?.toCity ?? "—"}
              </Text>
              <Text style={[styles.tripMeta, { color: colors.mutedForeground }]}>
                {trip?.departureTime ?? ""}{trip?.routeName ? ` · ${trip.routeName}` : ""}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.lineItem}>
            <Text style={[styles.lineLabel, { color: colors.mutedForeground }]}>
              Seats: {selectedSeats.join(", ")}
            </Text>
            <Text style={[styles.lineValue, { color: colors.foreground }]}>
              EGP {price} × {numPassengers}
            </Text>
          </View>

          <View style={styles.lineItem}>
            <Text style={[styles.lineLabel, { color: colors.mutedForeground }]}>Service fee</Text>
            <Text style={[styles.lineValue, { color: colors.foreground }]}>EGP 5</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {promoApplied && (
            <View style={styles.lineItem}>
              <Text style={[styles.lineLabel, { color: colors.success }]}>Promo (WEEKEND20)</Text>
              <Text style={[styles.lineValue, { color: colors.success }]}>−EGP {discount}</Text>
            </View>
          )}

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.lineItem}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>Total</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>
              EGP {finalTotal}
            </Text>
          </View>
        </View>

        {/* Promo Code */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Promo Code</Text>
          <View style={styles.promoRow}>
            <TextInput
              value={promoCode}
              onChangeText={(v) => { setPromoCode(v); setPromoError(""); setPromoApplied(false); }}
              placeholder="Enter promo code"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="characters"
              style={[
                styles.promoInput,
                { backgroundColor: colors.surfaceContainerLow, borderColor: promoApplied ? colors.success : colors.border, color: colors.foreground },
              ]}
              testID="promo-input"
            />
            <Pressable
              onPress={applyPromo}
              style={[styles.promoBtn, { backgroundColor: colors.primary }]}
              testID="apply-promo-btn"
            >
              <Text style={styles.promoBtnText}>Apply</Text>
            </Pressable>
          </View>
          {promoError ? (
            <Text style={[styles.promoMsg, { color: colors.destructive }]}>{promoError}</Text>
          ) : promoApplied ? (
            <Text style={[styles.promoMsg, { color: colors.success }]}>
              🎉 20% discount applied!
            </Text>
          ) : null}
        </View>

        {/* Payment Methods */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Payment Method</Text>

          {PAYMENT_METHODS.map((method) => (
            <Pressable
              key={method.id}
              onPress={() => {
                setSelectedMethod(method.id);
                if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              style={[
                styles.methodRow,
                {
                  backgroundColor:
                    selectedMethod === method.id ? colors.surfaceContainerLow : "transparent",
                  borderColor:
                    selectedMethod === method.id ? colors.primary : colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.methodIcon,
                  {
                    backgroundColor:
                      selectedMethod === method.id ? colors.primary : colors.surfaceContainerLow,
                  },
                ]}
              >
                <Feather
                  name={method.icon}
                  size={18}
                  color={selectedMethod === method.id ? "#fff" : colors.mutedForeground}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.methodLabel, { color: colors.foreground }]}>
                  {method.label}
                </Text>
                {method.last4 && (
                  <Text style={[styles.methodSub, { color: colors.mutedForeground }]}>
                    •••• {method.last4}
                  </Text>
                )}
              </View>

              <View
                style={[
                  styles.radio,
                  {
                    borderColor:
                      selectedMethod === method.id ? colors.primary : colors.border,
                  },
                ]}
              >
                {selectedMethod === method.id && (
                  <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />
                )}
              </View>
            </Pressable>
          ))}
        </View>

        {/* Security Note */}
        <View style={[styles.securityNote, { backgroundColor: colors.surfaceContainerLow }]}>
          <Feather name="lock" size={14} color={colors.success} />
          <Text style={[styles.securityText, { color: colors.mutedForeground }]}>
            Your payment is secured with 256-bit SSL encryption
          </Text>
        </View>
      </ScrollView>

      {/* Pay Button */}
      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        <View>
          <Text style={[styles.payLabel, { color: colors.mutedForeground }]}>You pay</Text>
          <Text style={[styles.payAmount, { color: colors.primary }]}>EGP {finalTotal}</Text>
        </View>
        <Pressable
          onPress={handlePay}
          disabled={loading || !trip}
          style={({ pressed }) => [
            styles.payBtn,
            { backgroundColor: colors.primary },
            (loading || !trip) && { opacity: 0.7 },
            pressed && { opacity: 0.85 },
          ]}
          testID="pay-btn"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather name="check" size={18} color="#fff" />
              <Text style={styles.payBtnText}>Confirm Payment</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
  },
  content: {
    padding: 16,
    gap: 12,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    gap: 14,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLeft: { gap: 4 },
  routeLabel: {
    fontSize: 16,
    fontWeight: "700",
  },
  tripMeta: {
    fontSize: 13,
    fontWeight: "500",
  },
  divider: { height: 1 },
  lineItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lineLabel: { fontSize: 14, fontWeight: "500" },
  lineValue: { fontSize: 14, fontWeight: "600" },
  totalLabel: { fontSize: 16, fontWeight: "700" },
  totalValue: { fontSize: 20, fontWeight: "800" },
  methodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  methodIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  methodLabel: { fontSize: 15, fontWeight: "700" },
  methodSub: { fontSize: 12, fontWeight: "500", marginTop: 2 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  securityText: {
    fontSize: 12,
    fontWeight: "500",
    flex: 1,
  },
  promoRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  promoInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    fontSize: 14,
    fontWeight: "600",
    letterSpacing: 1,
  },
  promoBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  promoBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  promoMsg: {
    fontSize: 13,
    fontWeight: "600",
  },
  bottomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderTopWidth: 1,
  },
  payLabel: { fontSize: 12, fontWeight: "600" },
  payAmount: { fontSize: 24, fontWeight: "800" },
  payBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
  },
  payBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
});

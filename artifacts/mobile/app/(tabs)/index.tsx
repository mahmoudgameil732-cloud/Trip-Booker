import { Feather, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Image,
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
import { useNotifications } from "@/context/NotificationContext";
import { POPULAR_ROUTES } from "@/data/mockTrips";
import { api, ApiStation } from "@/lib/api";

const TAB_BAR_HEIGHT = Platform.OS === "web" ? 84 : 0;

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [passengers, setPassengers] = useState(1);
  const [travelDate, setTravelDate] = useState(new Date());
  const [activeType, setActiveType] = useState<"microbus" | "private">("microbus");
  const [stations, setStations] = useState<ApiStation[]>([]);
  const [fromFocused, setFromFocused] = useState(false);
  const [toFocused, setToFocused] = useState(false);

  useEffect(() => {
    api.trips.getStations()
      .then(setStations)
      .catch(() => {});
  }, []);

  const cities = [...new Set(stations.map(s => s.city))];

  const fromSuggestions = from.length >= 1
    ? cities.filter(c => c.toLowerCase().includes(from.toLowerCase()) && c.toLowerCase() !== from.toLowerCase())
    : [];

  const toSuggestions = to.length >= 1
    ? cities.filter(c => c.toLowerCase().includes(to.toLowerCase()) && c.toLowerCase() !== to.toLowerCase())
    : [];

  const RECENT_SEARCHES = [
    { from: "Cairo", to: "Alexandria", date: "Yesterday" },
    { from: "Cairo", to: "Aswan", date: "2 days ago" },
  ];

  const FAVOURITES = [
    { from: "Cairo", to: "Alexandria" },
    { from: "Giza", to: "Luxor" },
  ];

  const formatDate = (d: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };

  const shiftDate = (days: number) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTravelDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + days);
      return d;
    });
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = TAB_BAR_HEIGHT + (Platform.OS === "web" ? 0 : insets.bottom || 34);

  const swap = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const tmp = from;
    setFrom(to);
    setTo(tmp);
  };

  const handleSearch = () => {
    if (!from || !to) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: "/trip-results", params: { from, to, passengers: String(passengers) } });
  };

  const handleQuickRoute = (f: string, t: string) => {
    setFrom(f);
    setTo(t);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "AK";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad,
            backgroundColor: "rgba(255,255,255,0.92)",
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => router.push("/profile")}
          style={styles.profileRow}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View>
            <Text style={[styles.welcomeLabel, { color: colors.mutedForeground }]}>
              Welcome back
            </Text>
            <Text style={[styles.userName, { color: colors.primary }]}>
              {user?.name ?? "Guest"}
            </Text>
          </View>
        </Pressable>

        <View style={styles.headerRight}>
          <Text style={[styles.brandText, { color: colors.primary }]}>مواصلة</Text>
          <Pressable
            onPress={() => router.push("/notifications")}
            style={[styles.notifBtn, { backgroundColor: colors.surfaceContainerLow }]}
          >
            <Feather name="bell" size={20} color={colors.primary} />
            {unreadCount > 0 && (
              <View style={[styles.notifBadge, { backgroundColor: colors.destructive }]}>
                <Text style={styles.notifBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 16 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Search Card */}
        <View style={[styles.searchCard, { backgroundColor: colors.card }]}>
          {/* Transport Type Toggle */}
          <View style={[styles.toggle, { backgroundColor: colors.surfaceContainerLow }]}>
            <Pressable
              onPress={() => setActiveType("microbus")}
              style={[
                styles.toggleBtn,
                activeType === "microbus" && {
                  backgroundColor: colors.card,
                  shadowColor: "#000",
                  shadowOpacity: 0.08,
                  shadowRadius: 4,
                  elevation: 2,
                },
              ]}
            >
              <MaterialIcons
                name="directions-bus"
                size={18}
                color={activeType === "microbus" ? colors.primary : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.toggleLabel,
                  {
                    color:
                      activeType === "microbus" ? colors.primary : colors.mutedForeground,
                    fontWeight: activeType === "microbus" ? "700" : "500",
                  },
                ]}
              >
                Microbus
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveType("private")}
              style={[
                styles.toggleBtn,
                activeType === "private" && {
                  backgroundColor: colors.card,
                  shadowColor: "#000",
                  shadowOpacity: 0.08,
                  shadowRadius: 4,
                  elevation: 2,
                },
              ]}
            >
              <MaterialIcons
                name="directions-car"
                size={18}
                color={activeType === "private" ? colors.primary : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.toggleLabel,
                  {
                    color:
                      activeType === "private" ? colors.primary : colors.mutedForeground,
                    fontWeight: activeType === "private" ? "700" : "500",
                  },
                ]}
              >
                Private Car
              </Text>
            </Pressable>
          </View>

          {/* From Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
              FROM / من
            </Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerLow }]}>
              <Feather name="map-pin" size={18} color={colors.primary} style={{ opacity: 0.6 }} />
              <TextInput
                value={from}
                onChangeText={setFrom}
                onFocus={() => setFromFocused(true)}
                onBlur={() => setTimeout(() => setFromFocused(false), 150)}
                placeholder={cities.length > 0 ? `e.g. ${cities[0]}...` : "Starting point..."}
                placeholderTextColor={colors.mutedForeground}
                style={[styles.textInput, { color: colors.foreground }]}
                testID="from-input"
              />
              {from.length > 0 && (
                <Pressable onPress={() => setFrom("")}>
                  <Feather name="x" size={16} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>
            {fromFocused && fromSuggestions.length > 0 && (
              <View style={[styles.suggestions, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {fromSuggestions.slice(0, 5).map(c => (
                  <Pressable key={c} onPress={() => { setFrom(c); setFromFocused(false); }} style={[styles.suggestionItem, { borderBottomColor: colors.border }]}>
                    <Feather name="map-pin" size={14} color={colors.primary} />
                    <Text style={[styles.suggestionText, { color: colors.foreground }]}>{c}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Swap Button */}
          <View style={styles.swapContainer}>
            <Pressable onPress={swap} style={[styles.swapBtn, { backgroundColor: colors.primary }]}>
              <Feather name="refresh-cw" size={18} color="#fff" />
            </Pressable>
          </View>

          {/* To Input */}
          <View style={[styles.inputGroup, { marginTop: 4 }]}>
            <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
              TO / إلى
            </Text>
            <View style={[styles.inputRow, { backgroundColor: colors.surfaceContainerLow }]}>
              <Feather name="navigation" size={18} color={colors.destructive} style={{ opacity: 0.6 }} />
              <TextInput
                value={to}
                onChangeText={setTo}
                onFocus={() => setToFocused(true)}
                onBlur={() => setTimeout(() => setToFocused(false), 150)}
                placeholder={cities.length > 1 ? `e.g. ${cities[1]}...` : "Where to?"}
                placeholderTextColor={colors.mutedForeground}
                style={[styles.textInput, { color: colors.foreground }]}
                testID="to-input"
              />
              {to.length > 0 && (
                <Pressable onPress={() => setTo("")}>
                  <Feather name="x" size={16} color={colors.mutedForeground} />
                </Pressable>
              )}
            </View>
            {toFocused && toSuggestions.length > 0 && (
              <View style={[styles.suggestions, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {toSuggestions.slice(0, 5).map(c => (
                  <Pressable key={c} onPress={() => { setTo(c); setToFocused(false); }} style={[styles.suggestionItem, { borderBottomColor: colors.border }]}>
                    <Feather name="navigation" size={14} color={colors.destructive} />
                    <Text style={[styles.suggestionText, { color: colors.foreground }]}>{c}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* Date Picker Row */}
          <View style={[styles.passRow, { backgroundColor: colors.surfaceContainerLow }]}>
            <View style={styles.passLeft}>
              <Feather name="calendar" size={18} color={colors.mutedForeground} />
              <Text style={[styles.passText, { color: colors.foreground }]}>
                {formatDate(travelDate)}
              </Text>
            </View>
            <View style={styles.passControls}>
              <Pressable
                onPress={() => shiftDate(-1)}
                style={[styles.passBtn, { backgroundColor: colors.card }]}
              >
                <Feather name="chevron-left" size={16} color={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => shiftDate(1)}
                style={[styles.passBtn, { backgroundColor: colors.card }]}
              >
                <Feather name="chevron-right" size={16} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          {/* Passengers */}
          <View style={[styles.passRow, { backgroundColor: colors.surfaceContainerLow }]}>
            <View style={styles.passLeft}>
              <Feather name="users" size={18} color={colors.mutedForeground} />
              <Text style={[styles.passText, { color: colors.foreground }]}>
                {passengers} {passengers === 1 ? "Passenger" : "Passengers"}
              </Text>
            </View>
            <View style={styles.passControls}>
              <Pressable
                onPress={() => setPassengers(Math.max(1, passengers - 1))}
                style={[styles.passBtn, { backgroundColor: colors.card }]}
              >
                <Feather name="minus" size={16} color={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => setPassengers(Math.min(10, passengers + 1))}
                style={[styles.passBtn, { backgroundColor: colors.card }]}
              >
                <Feather name="plus" size={16} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          {/* Search Button */}
          <Pressable
            onPress={handleSearch}
            style={({ pressed }) => [
              styles.searchBtn,
              { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
              (!from || !to) && { opacity: 0.5 },
            ]}
            disabled={!from || !to}
            testID="search-btn"
          >
            <Feather name="search" size={20} color="#fff" />
            <Text style={styles.searchBtnText}>Search trips / بحث</Text>
          </Pressable>
        </View>

        {/* Promo Banner */}
        <View style={[styles.promoBanner, { backgroundColor: colors.primaryContainer }]}>
          <Image
            source={require("@/assets/images/promo-bus.png")}
            style={styles.promoImage}
            resizeMode="cover"
          />
          <View style={styles.promoOverlay}>
            <Text style={styles.promoTitle}>Weekend Deal 🎉</Text>
            <Text style={styles.promoSub}>20% off all trips this weekend</Text>
            <View style={styles.promoChip}>
              <Text style={styles.promoChipText}>WEEKEND20</Text>
            </View>
          </View>
        </View>

        {/* Recent Searches */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Searches</Text>
            <Feather name="clock" size={16} color={colors.mutedForeground} />
          </View>
          <View style={[styles.recentCard, { backgroundColor: colors.card }]}>
            {RECENT_SEARCHES.map((item, idx) => (
              <React.Fragment key={`${item.from}-${item.to}`}>
                {idx > 0 && <View style={[styles.sep, { backgroundColor: colors.border }]} />}
                <Pressable
                  onPress={() => { setFrom(item.from); setTo(item.to); }}
                  style={({ pressed }) => [styles.recentRow, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <View style={[styles.recentIcon, { backgroundColor: colors.surfaceContainerLow }]}>
                    <Feather name="clock" size={14} color={colors.mutedForeground} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.recentRoute, { color: colors.foreground }]}>
                      {item.from} → {item.to}
                    </Text>
                    <Text style={[styles.recentDate, { color: colors.mutedForeground }]}>{item.date}</Text>
                  </View>
                  <Feather name="arrow-up-left" size={16} color={colors.mutedForeground} />
                </Pressable>
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* Favourite Routes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Favourite Routes</Text>
            <Feather name="heart" size={16} color={colors.destructive} />
          </View>
          <View style={styles.favRow}>
            {FAVOURITES.map((fav) => (
              <Pressable
                key={`${fav.from}-${fav.to}`}
                onPress={() => { setFrom(fav.from); setTo(fav.to); }}
                style={({ pressed }) => [
                  styles.favCard,
                  { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <Feather name="heart" size={14} color={colors.destructive} />
                <Text style={[styles.favFrom, { color: colors.foreground }]}>{fav.from}</Text>
                <Feather name="arrow-right" size={12} color={colors.mutedForeground} />
                <Text style={[styles.favTo, { color: colors.foreground }]}>{fav.to}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Popular Routes */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Popular Routes
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.routeScroll}>
            {POPULAR_ROUTES.map((route) => (
              <Pressable
                key={`${route.from}-${route.to}`}
                onPress={() => handleQuickRoute(route.from, route.to)}
                style={({ pressed }) => [
                  styles.routeChip,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View style={styles.routeChipInner}>
                  <Text style={[styles.routeCity, { color: colors.foreground }]}>
                    {route.from}
                  </Text>
                  <Feather name="arrow-right" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.routeCity, { color: colors.foreground }]}>
                    {route.to}
                  </Text>
                </View>
                <Text style={[styles.routeMeta, { color: colors.mutedForeground }]}>
                  from EGP {route.price} · {route.duration}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
  },
  welcomeLabel: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  userName: {
    fontSize: 16,
    fontWeight: "700",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  brandText: {
    fontSize: 20,
    fontWeight: "800",
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  notifBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  notifBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "700",
  },
  content: {
    padding: 16,
    gap: 16,
  },
  searchCard: {
    borderRadius: 20,
    padding: 20,
    shadowColor: "#003178",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 3,
  },
  toggle: {
    flexDirection: "row",
    borderRadius: 999,
    padding: 4,
    marginBottom: 20,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 999,
  },
  toggleLabel: {
    fontSize: 14,
  },
  inputGroup: {
    marginBottom: 12,
    zIndex: 10,
    position: "relative",
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 6,
    paddingLeft: 4,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    padding: 0,
  },
  suggestions: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    zIndex: 100,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  suggestionText: {
    fontSize: 14,
    fontWeight: "600",
  },
  swapContainer: {
    alignItems: "flex-end",
    marginRight: 8,
    marginVertical: -4,
    zIndex: 10,
  },
  swapBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#003178",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  passRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
    marginBottom: 20,
  },
  passLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  passText: {
    fontSize: 15,
    fontWeight: "600",
  },
  passControls: {
    flexDirection: "row",
    gap: 8,
  },
  passBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  searchBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 999,
  },
  searchBtnText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
  },
  promoBanner: {
    borderRadius: 16,
    overflow: "hidden",
    height: 160,
  },
  promoImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.4,
  },
  promoOverlay: {
    flex: 1,
    padding: 20,
    justifyContent: "flex-end",
  },
  promoTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
  },
  promoSub: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 13,
    fontWeight: "500",
    marginTop: 2,
  },
  promoChip: {
    marginTop: 10,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.4)",
  },
  promoChipText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
  },
  recentCard: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  recentIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  recentRoute: {
    fontSize: 14,
    fontWeight: "700",
  },
  recentDate: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  sep: {
    height: 1,
    marginHorizontal: 14,
  },
  favRow: {
    flexDirection: "row",
    gap: 10,
  },
  favCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  favFrom: {
    fontSize: 13,
    fontWeight: "700",
  },
  favTo: {
    fontSize: 13,
    fontWeight: "700",
  },
  routeScroll: {
    marginHorizontal: -4,
  },
  routeChip: {
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    minWidth: 160,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  routeChipInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  routeCity: {
    fontSize: 14,
    fontWeight: "700",
  },
  routeMeta: {
    fontSize: 12,
    fontWeight: "500",
  },
});

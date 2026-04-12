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

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useBookings } from "@/context/BookingContext";
import { api } from "@/lib/api";

const RATING_ASPECTS = [
  { id: "comfort", label: "Comfort", icon: "smile" as const },
  { id: "punctuality", label: "Punctuality", icon: "clock" as const },
  { id: "cleanliness", label: "Cleanliness", icon: "wind" as const },
  { id: "driver", label: "Driver", icon: "user" as const },
];

const QUICK_COMMENTS = [
  "Very comfortable ride",
  "On time departure",
  "Clean vehicle",
  "Friendly driver",
  "Good value for money",
  "Would book again",
];

export default function RatingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { bookingId, tripId, driverUserId } = useLocalSearchParams<{
    bookingId: string;
    tripId?: string;
    driverUserId?: string;
  }>();
  const { getBooking } = useBookings();
  const { user } = useAuth();

  const booking = getBooking(bookingId ?? "");
  const trip = booking?.trip;

  const [overallRating, setOverallRating] = useState(0);
  const [aspectRatings, setAspectRatings] = useState<Record<string, number>>({});
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [alreadyRated, setAlreadyRated] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const dbTripId = tripId ? parseInt(tripId) : (trip?.id ? parseInt(trip.id) : null);
  const rateeId = driverUserId ? parseInt(driverUserId) : null;

  useEffect(() => {
    if (!user?.id || !dbTripId) return;
    api.ratings.check(user.id, dbTripId)
      .then(({ hasRated }) => setAlreadyRated(hasRated))
      .catch(() => {});
  }, [user?.id, dbTripId]);

  const handleStar = (rating: number) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOverallRating(rating);
  };

  const handleAspect = (aspect: string, rating: number) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAspectRatings({ ...aspectRatings, [aspect]: rating });
  };

  const toggleTag = (tag: string) => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);
  };

  const handleSubmit = async () => {
    if (!overallRating || !user?.id || !dbTripId) return;
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSubmitting(true);

    const fullComment = [
      ...selectedTags,
      comment.trim(),
    ].filter(Boolean).join(". ");

    try {
      if (rateeId) {
        await api.ratings.submit({
          raterId: user.id,
          rateeId,
          tripId: dbTripId,
          bookingId: bookingId ? parseInt(bookingId) : undefined,
          score: overallRating,
          comment: fullComment || undefined,
          raterRole: "rider",
        });
      }
      setSubmitted(true);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTimeout(() => router.replace("/bookings"), 1500);
    } catch {
      setSubmitting(false);
    }
  };

  const ratingLabel =
    overallRating === 5 ? "Excellent! · ممتاز"
      : overallRating === 4 ? "Very Good · جيد جداً"
      : overallRating === 3 ? "Good · جيد"
      : overallRating === 2 ? "Fair · مقبول"
      : overallRating === 1 ? "Poor · ضعيف"
      : "Tap to rate";

  if (submitted) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }]}>
        <View style={[styles.successIcon, { backgroundColor: "#dcfce7" }]}>
          <Feather name="check" size={40} color="#16a34a" />
        </View>
        <Text style={[styles.successTitle, { color: colors.foreground }]}>Thank you!</Text>
        <Text style={[styles.successSub, { color: colors.mutedForeground }]}>Your rating has been submitted.</Text>
      </View>
    );
  }

  if (alreadyRated) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surfaceContainerLow }]}>
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Rate Your Trip</Text>
          <View style={{ width: 38 }} />
        </View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40, gap: 16 }}>
          <Feather name="star" size={48} color="#f59e0b" />
          <Text style={[styles.successTitle, { color: colors.foreground }]}>Already Rated</Text>
          <Text style={[styles.successSub, { color: colors.mutedForeground, textAlign: "center" }]}>You have already submitted a rating for this trip.</Text>
          <Pressable onPress={() => router.replace("/bookings")} style={[styles.submitBtn, { backgroundColor: colors.primary, marginTop: 8 }]}>
            <Text style={styles.submitBtnText}>Back to Bookings</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surfaceContainerLow }]}>
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Rate Your Trip</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: 100 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {trip && (
          <View style={[styles.tripChip, { backgroundColor: colors.secondaryContainer }]}>
            <Text style={[styles.tripChipText, { color: colors.secondaryContainerForeground }]}>
              {trip.from} → {trip.to} · {trip.operator}
            </Text>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Overall Rating</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable key={star} onPress={() => handleStar(star)} style={styles.starBtn}>
                <Feather
                  name="star"
                  size={38}
                  color={star <= overallRating ? "#f59e0b" : colors.border}
                  style={{ opacity: star <= overallRating ? 1 : 0.5 }}
                />
              </Pressable>
            ))}
          </View>
          <Text style={[styles.ratingLabel, { color: overallRating > 0 ? colors.foreground : colors.mutedForeground, fontWeight: overallRating > 0 ? "800" : "500" }]}>
            {ratingLabel}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Rate Specific Aspects</Text>
          {RATING_ASPECTS.map((aspect) => (
            <View key={aspect.id} style={styles.aspectRow}>
              <View style={styles.aspectLeft}>
                <View style={[styles.aspectIcon, { backgroundColor: colors.surfaceContainerLow }]}>
                  <Feather name={aspect.icon} size={16} color={colors.primary} />
                </View>
                <Text style={[styles.aspectLabel, { color: colors.foreground }]}>{aspect.label}</Text>
              </View>
              <View style={styles.miniStars}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable key={star} onPress={() => handleAspect(aspect.id, star)}>
                    <Feather name="star" size={20} color={star <= (aspectRatings[aspect.id] ?? 0) ? "#f59e0b" : colors.border} />
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>What went well?</Text>
          <View style={styles.tags}>
            {QUICK_COMMENTS.map((tag) => (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                style={[
                  styles.tag,
                  {
                    backgroundColor: selectedTags.includes(tag) ? colors.primary : colors.surfaceContainerLow,
                    borderColor: selectedTags.includes(tag) ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.tagText, { color: selectedTags.includes(tag) ? "#fff" : colors.foreground }]}>{tag}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Write a Review (Optional)</Text>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Share your experience..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            numberOfLines={4}
            maxLength={300}
            style={[styles.textarea, { backgroundColor: colors.surfaceContainerLow, color: colors.foreground, borderColor: colors.border }]}
            testID="review-input"
          />
          <Text style={[styles.charCount, { color: colors.mutedForeground }]}>{comment.length}/300</Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          onPress={handleSubmit}
          disabled={!overallRating || submitting || !user?.id}
          style={({ pressed }) => [
            styles.submitBtn,
            { backgroundColor: colors.primary },
            (!overallRating || submitting || !user?.id) && { opacity: 0.5 },
            pressed && { opacity: 0.85 },
          ]}
          testID="submit-review-btn"
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather name="send" size={18} color="#fff" />
              <Text style={styles.submitBtnText}>Submit Review · إرسال</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, gap: 10 },
  backBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 18, fontWeight: "700" },
  content: { padding: 16, gap: 12, alignItems: "center" },
  tripChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  tripChipText: { fontSize: 13, fontWeight: "700" },
  card: { width: "100%", borderRadius: 20, padding: 20, gap: 14, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  starsRow: { flexDirection: "row", justifyContent: "center", gap: 8 },
  starBtn: { padding: 4 },
  ratingLabel: { textAlign: "center", fontSize: 18, letterSpacing: -0.3 },
  aspectRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  aspectLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  aspectIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  aspectLabel: { fontSize: 14, fontWeight: "600" },
  miniStars: { flexDirection: "row", gap: 2 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1.5 },
  tagText: { fontSize: 13, fontWeight: "600" },
  textarea: { borderRadius: 14, borderWidth: 1.5, padding: 14, fontSize: 15, fontWeight: "500", lineHeight: 22, minHeight: 100, textAlignVertical: "top" },
  charCount: { fontSize: 11, fontWeight: "600", textAlign: "right" },
  bottomBar: { padding: 16, borderTopWidth: 1 },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, borderRadius: 999 },
  submitBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  successIcon: { width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  successTitle: { fontSize: 28, fontWeight: "800" },
  successSub: { fontSize: 15, fontWeight: "400", marginTop: 6 },
});

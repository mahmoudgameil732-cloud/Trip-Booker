import { Router } from "express";
import { db, ratingsTable, driversTable, usersTable, bookingsTable } from "@workspace/db";
import { eq, and, avg } from "drizzle-orm";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { raterId, rateeId, tripId, bookingId, score, comment, raterRole } = req.body;
    if (!raterId || !rateeId || !tripId || !score || !raterRole) {
      return res.status(400).json({ error: "raterId, rateeId, tripId, score, and raterRole are required" });
    }
    if (score < 1 || score > 5) {
      return res.status(400).json({ error: "score must be between 1 and 5" });
    }

    const existing = await db
      .select()
      .from(ratingsTable)
      .where(and(eq(ratingsTable.raterId, raterId), eq(ratingsTable.tripId, tripId)))
      .limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: "You have already rated this trip" });
    }

    const [rating] = await db
      .insert(ratingsTable)
      .values({ raterId, rateeId, tripId, bookingId: bookingId ?? null, score, comment: comment ?? null, raterRole })
      .returning();

    if (raterRole === "rider") {
      const [driverRow] = await db
        .select()
        .from(driversTable)
        .where(eq(driversTable.userId, rateeId))
        .limit(1);
      if (driverRow) {
        const [avgResult] = await db
          .select({ avg: avg(ratingsTable.score) })
          .from(ratingsTable)
          .where(eq(ratingsTable.rateeId, rateeId));
        const newAvg = parseFloat(avgResult?.avg ?? "0").toFixed(1);
        await db
          .update(driversTable)
          .set({ rating: newAvg })
          .where(eq(driversTable.userId, rateeId));
      }
    }

    return res.status(201).json({ rating });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/driver/:driverId", async (req, res) => {
  try {
    const driverId = parseInt(req.params.driverId);
    if (isNaN(driverId)) return res.status(400).json({ error: "Invalid driver id" });

    const [driverRow] = await db.select().from(driversTable).where(eq(driversTable.id, driverId)).limit(1);
    if (!driverRow) return res.status(404).json({ error: "Driver not found" });

    const ratings = await db
      .select({
        id: ratingsTable.id,
        score: ratingsTable.score,
        comment: ratingsTable.comment,
        raterRole: ratingsTable.raterRole,
        tripId: ratingsTable.tripId,
        createdAt: ratingsTable.createdAt,
        raterName: usersTable.name,
      })
      .from(ratingsTable)
      .leftJoin(usersTable, eq(ratingsTable.raterId, usersTable.id))
      .where(and(eq(ratingsTable.rateeId, driverRow.userId), eq(ratingsTable.raterRole, "rider")));

    return res.json(ratings);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/check/:raterId/:tripId", async (req, res) => {
  try {
    const raterId = parseInt(req.params.raterId);
    const tripId = parseInt(req.params.tripId);
    if (isNaN(raterId) || isNaN(tripId)) return res.status(400).json({ error: "Invalid ids" });
    const existing = await db
      .select()
      .from(ratingsTable)
      .where(and(eq(ratingsTable.raterId, raterId), eq(ratingsTable.tripId, tripId)))
      .limit(1);
    return res.json({ hasRated: existing.length > 0 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

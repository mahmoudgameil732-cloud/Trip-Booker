import { Router } from "express";
import { db, driverShiftsTable, driversTable, tripsTable, routesTable, usersTable } from "@workspace/db";
import { eq, and, ne, inArray } from "drizzle-orm";

const router = Router();

function genBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

router.post("/", async (req, res) => {
  try {
    const { driverId, station, shiftPeriod, routeId } = req.body;
    if (!driverId || !station) return res.status(400).json({ error: "driverId and station required" });

    // End any stale active shifts before creating a new one.
    // This guarantees every call to POST /shifts produces a brand-new record.
    const staleShifts = await db
      .select({ id: driverShiftsTable.id })
      .from(driverShiftsTable)
      .where(and(eq(driverShiftsTable.driverId, driverId), eq(driverShiftsTable.status, "active")));

    if (staleShifts.length > 0) {
      await db
        .update(driverShiftsTable)
        .set({ status: "completed", endedAt: new Date(), queueStatus: "idle", activeTripId: null })
        .where(inArray(driverShiftsTable.id, staleShifts.map(s => s.id)));
    }

    // Always insert a fresh shift record — never reuse an old one.
    const [shift] = await db
      .insert(driverShiftsTable)
      .values({
        driverId,
        routeId: routeId ?? null,
        station,
        shiftPeriod: shiftPeriod ?? "morning",
        status: "active",
        queueStatus: "idle",
        queuePosition: 0,
      })
      .returning();

    return res.status(201).json({ shift, restored: false });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/driver/:driverId/active", async (req, res) => {
  try {
    const driverId = parseInt(req.params.driverId);
    if (isNaN(driverId)) return res.status(400).json({ error: "Invalid driverId" });

    const [shift] = await db
      .select()
      .from(driverShiftsTable)
      .where(and(eq(driverShiftsTable.driverId, driverId), eq(driverShiftsTable.status, "active")))
      .limit(1);

    if (!shift) return res.status(404).json({ error: "No active shift" });

    let activeTrip = null;
    if (shift.activeTripId) {
      const [trip] = await db
        .select({
          id: tripsTable.id,
          departureTime: tripsTable.departureTime,
          arrivalTime: tripsTable.arrivalTime,
          shiftPeriod: tripsTable.shiftPeriod,
          direction: tripsTable.direction,
          status: tripsTable.status,
          totalSeats: tripsTable.totalSeats,
          routeId: tripsTable.routeId,
          routeName: routesTable.name,
          fromCity: routesTable.fromCity,
          toCity: routesTable.toCity,
          price: routesTable.price,
          durationMinutes: routesTable.durationMinutes,
          loadingMinutes: routesTable.loadingMinutes,
        })
        .from(tripsTable)
        .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
        .where(eq(tripsTable.id, shift.activeTripId))
        .limit(1);
      activeTrip = trip ?? null;
    }

    return res.json({ shift, activeTrip });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid shift id" });

    const { queueStatus, queuePosition, activeTripId, status } = req.body;
    const update: Record<string, unknown> = {};
    if (queueStatus !== undefined) update.queueStatus = queueStatus;
    if (queuePosition !== undefined) update.queuePosition = queuePosition;
    if (activeTripId !== undefined) update.activeTripId = activeTripId;
    if (status !== undefined) update.status = status;

    const [shift] = await db
      .update(driverShiftsTable)
      .set(update)
      .where(eq(driverShiftsTable.id, id))
      .returning();

    if (!shift) return res.status(404).json({ error: "Shift not found" });
    return res.json({ shift });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/end", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid shift id" });

    const [existing] = await db
      .select({ id: driverShiftsTable.id, driverId: driverShiftsTable.driverId })
      .from(driverShiftsTable)
      .where(eq(driverShiftsTable.id, id))
      .limit(1);

    if (!existing) return res.status(404).json({ error: "Shift not found" });

    // Cancel all scheduled/active trips belonging to this driver
    const cancelledTrips = await db
      .update(tripsTable)
      .set({ status: "cancelled" })
      .where(and(
        eq(tripsTable.driverId, existing.driverId),
        ne(tripsTable.status, "completed"),
        ne(tripsTable.status, "cancelled"),
      ))
      .returning({ id: tripsTable.id });

    const [shift] = await db
      .update(driverShiftsTable)
      .set({ status: "completed", endedAt: new Date(), queueStatus: "idle", activeTripId: null })
      .where(eq(driverShiftsTable.id, id))
      .returning();

    return res.json({ shift, cancelledTrips: cancelledTrips.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// GET /shifts/active — list all active driver shifts (for admin)
router.get("/active", async (_req, res) => {
  try {
    const shifts = await db
      .select({
        id: driverShiftsTable.id,
        driverId: driverShiftsTable.driverId,
        station: driverShiftsTable.station,
        shiftPeriod: driverShiftsTable.shiftPeriod,
        status: driverShiftsTable.status,
        queueStatus: driverShiftsTable.queueStatus,
        queuePosition: driverShiftsTable.queuePosition,
        startedAt: driverShiftsTable.startedAt,
        endedAt: driverShiftsTable.endedAt,
        activeTripId: driverShiftsTable.activeTripId,
        driverName: usersTable.name,
        driverPhone: usersTable.phone,
        vehicleType: driversTable.vehicleType,
        vehicleNumber: driversTable.vehicleNumber,
      })
      .from(driverShiftsTable)
      .leftJoin(driversTable, eq(driverShiftsTable.driverId, driversTable.id))
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .where(eq(driverShiftsTable.status, "active"))
      .orderBy(driverShiftsTable.startedAt);
    return res.json(shifts);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export { genBookingCode };
export default router;

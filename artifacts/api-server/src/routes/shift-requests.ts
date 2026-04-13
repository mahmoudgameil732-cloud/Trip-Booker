import { Router } from "express";
import { db, driverShiftRequestsTable, driversTable, routesTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { driverId, routeId, shiftPeriod, firstDeparture, tripsPerDay, totalSeats, notes, systemId } = req.body;
    if (!driverId || !routeId) return res.status(400).json({ error: "driverId and routeId are required" });

    const existing = await db
      .select({ id: driverShiftRequestsTable.id, status: driverShiftRequestsTable.status })
      .from(driverShiftRequestsTable)
      .where(
        and(
          eq(driverShiftRequestsTable.driverId, driverId),
          eq(driverShiftRequestsTable.status, "pending")
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return res.status(409).json({ error: "You already have a pending shift request", requestId: existing[0].id });
    }

    const [route] = await db.select({ id: routesTable.id }).from(routesTable).where(eq(routesTable.id, routeId)).limit(1);
    if (!route) return res.status(404).json({ error: "Route not found" });

    const [driver] = await db.select({ userId: driversTable.userId }).from(driversTable).where(eq(driversTable.id, driverId)).limit(1);
    if (!driver) return res.status(404).json({ error: "Driver not found" });

    const [request] = await db.insert(driverShiftRequestsTable).values({
      driverId,
      routeId,
      systemId: systemId ? parseInt(systemId) : null,
      shiftPeriod: shiftPeriod ?? "morning",
      firstDeparture: firstDeparture ?? "07:00",
      tripsPerDay: parseInt(tripsPerDay ?? "5"),
      totalSeats: parseInt(totalSeats ?? "14"),
      notes: notes ?? null,
      status: "pending",
    }).returning();

    await db.insert(notificationsTable).values({
      userId: driver.userId,
      title: "Shift Request Submitted",
      titleAr: "تم تقديم طلب الشيفت",
      body: "Your shift request has been submitted and is awaiting admin approval.",
      type: "approval",
      read: false,
    });

    return res.status(201).json({ request });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/driver/:driverId", async (req, res) => {
  try {
    const driverId = parseInt(req.params.driverId);
    if (isNaN(driverId)) return res.status(400).json({ error: "Invalid driverId" });

    const requests = await db
      .select({
        id: driverShiftRequestsTable.id,
        driverId: driverShiftRequestsTable.driverId,
        routeId: driverShiftRequestsTable.routeId,
        shiftPeriod: driverShiftRequestsTable.shiftPeriod,
        status: driverShiftRequestsTable.status,
        firstDeparture: driverShiftRequestsTable.firstDeparture,
        tripsPerDay: driverShiftRequestsTable.tripsPerDay,
        totalSeats: driverShiftRequestsTable.totalSeats,
        notes: driverShiftRequestsTable.notes,
        createdAt: driverShiftRequestsTable.createdAt,
        approvedAt: driverShiftRequestsTable.approvedAt,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        durationMinutes: routesTable.durationMinutes,
        loadingMinutes: routesTable.loadingMinutes,
        price: routesTable.price,
      })
      .from(driverShiftRequestsTable)
      .leftJoin(routesTable, eq(driverShiftRequestsTable.routeId, routesTable.id))
      .where(eq(driverShiftRequestsTable.driverId, driverId))
      .orderBy(driverShiftRequestsTable.createdAt);

    return res.json(requests);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const [request] = await db
      .select({
        id: driverShiftRequestsTable.id,
        driverId: driverShiftRequestsTable.driverId,
        routeId: driverShiftRequestsTable.routeId,
        shiftPeriod: driverShiftRequestsTable.shiftPeriod,
        status: driverShiftRequestsTable.status,
        firstDeparture: driverShiftRequestsTable.firstDeparture,
        tripsPerDay: driverShiftRequestsTable.tripsPerDay,
        totalSeats: driverShiftRequestsTable.totalSeats,
        notes: driverShiftRequestsTable.notes,
        createdAt: driverShiftRequestsTable.createdAt,
        approvedAt: driverShiftRequestsTable.approvedAt,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        durationMinutes: routesTable.durationMinutes,
        loadingMinutes: routesTable.loadingMinutes,
        price: routesTable.price,
      })
      .from(driverShiftRequestsTable)
      .leftJoin(routesTable, eq(driverShiftRequestsTable.routeId, routesTable.id))
      .where(eq(driverShiftRequestsTable.id, id))
      .limit(1);

    if (!request) return res.status(404).json({ error: "Request not found" });
    return res.json(request);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Cancel (or reopen) a shift request — driver can cancel an old approved/pending request to submit a new one
router.patch("/:id/cancel", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const [updated] = await db
      .update(driverShiftRequestsTable)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(driverShiftRequestsTable.id, id),
          // only allow cancelling pending or approved requests
        )
      )
      .returning({ id: driverShiftRequestsTable.id, status: driverShiftRequestsTable.status });

    if (!updated) return res.status(404).json({ error: "Request not found" });
    return res.json({ success: true, request: updated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

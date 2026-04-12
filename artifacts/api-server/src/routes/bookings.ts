import { Router } from "express";
import { db, bookingsTable, tripsTable, routesTable, notificationsTable, driversTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { riderId, tripId, seats, seatNumbers, totalPrice } = req.body;
    if (!riderId || !tripId || !seats || !totalPrice) {
      return res.status(400).json({ error: "riderId, tripId, seats, and totalPrice are required" });
    }

    const [trip] = await db.select().from(tripsTable).where(eq(tripsTable.id, tripId)).limit(1);
    if (!trip) return res.status(404).json({ error: "Trip not found" });
    if (trip.status !== "scheduled") return res.status(400).json({ error: "Trip is not available for booking" });

    const existingBookings = await db
      .select({ seats: bookingsTable.seats })
      .from(bookingsTable)
      .where(and(eq(bookingsTable.tripId, tripId), eq(bookingsTable.status, "confirmed")));
    const bookedCount = existingBookings.reduce((s, b) => s + b.seats, 0);
    if (bookedCount + seats > trip.totalSeats) {
      return res.status(400).json({ error: "Not enough seats available" });
    }

    const [booking] = await db.insert(bookingsTable).values({
      riderId,
      tripId,
      seats,
      seatNumbers: Array.isArray(seatNumbers) ? seatNumbers.join(",") : (seatNumbers ?? ""),
      totalPrice,
      status: "confirmed",
    }).returning();

    const [routeInfo] = await db
      .select({ name: routesTable.name })
      .from(routesTable)
      .where(eq(routesTable.id, trip.routeId))
      .limit(1);

    if (trip.driverId) {
      const [driverInfo] = await db.select({ userId: driversTable.userId }).from(driversTable).where(eq(driversTable.id, trip.driverId)).limit(1);
      if (driverInfo) {
        const [riderInfo] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, riderId)).limit(1);
        await db.insert(notificationsTable).values({
          userId: driverInfo.userId,
          title: "New Rider Booked",
          titleAr: "تم حجز مقعد جديد",
          body: `${riderInfo?.name ?? "A rider"} booked ${seats} seat(s) on ${routeInfo?.name ?? "your trip"}.`,
          type: "booking",
          read: false,
        });
      }
    }

    await db.insert(notificationsTable).values({
      userId: riderId,
      title: "Booking Confirmed",
      titleAr: "تم تأكيد الحجز",
      body: `Your booking for ${routeInfo?.name ?? "the trip"} at ${trip.departureTime} has been confirmed.`,
      type: "booking",
      read: false,
    });

    return res.status(201).json({ booking });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/my/:riderId", async (req, res) => {
  try {
    const riderId = parseInt(req.params.riderId);
    if (isNaN(riderId)) return res.status(400).json({ error: "Invalid rider id" });

    const bookings = await db
      .select({
        id: bookingsTable.id,
        seats: bookingsTable.seats,
        seatNumbers: bookingsTable.seatNumbers,
        totalPrice: bookingsTable.totalPrice,
        status: bookingsTable.status,
        createdAt: bookingsTable.createdAt,
        tripId: bookingsTable.tripId,
        departureTime: tripsTable.departureTime,
        arrivalTime: tripsTable.arrivalTime,
        tripStatus: tripsTable.status,
        driverId: tripsTable.driverId,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
        durationMinutes: routesTable.durationMinutes,
      })
      .from(bookingsTable)
      .leftJoin(tripsTable, eq(bookingsTable.tripId, tripsTable.id))
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .where(eq(bookingsTable.riderId, riderId))
      .orderBy(bookingsTable.createdAt);

    return res.json(bookings);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/cancel", async (req, res) => {
  try {
    const bookingId = parseInt(req.params.id);
    const { riderId } = req.body;
    if (isNaN(bookingId) || !riderId) return res.status(400).json({ error: "Invalid request" });

    const [existingBooking] = await db
      .select({ id: bookingsTable.id, tripId: bookingsTable.tripId })
      .from(bookingsTable)
      .where(and(eq(bookingsTable.id, bookingId), eq(bookingsTable.riderId, riderId)))
      .limit(1);

    if (!existingBooking) return res.status(404).json({ error: "Booking not found" });

    const [trip] = await db
      .select({ status: tripsTable.status })
      .from(tripsTable)
      .where(eq(tripsTable.id, existingBooking.tripId))
      .limit(1);

    if (trip && trip.status !== "arrived" && trip.status !== "scheduled") {
      return res.status(400).json({
        error: "Cannot cancel: trip is currently active. Wait for driver to mark arrival.",
        errorAr: "لا يمكن الإلغاء: الرحلة نشطة حالياً. انتظر حتى يؤكد السائق الوصول.",
        tripStatus: trip.status,
      });
    }

    const [booking] = await db
      .update(bookingsTable)
      .set({ status: "cancelled" })
      .where(and(eq(bookingsTable.id, bookingId), eq(bookingsTable.riderId, riderId)))
      .returning();

    return res.json({ booking });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

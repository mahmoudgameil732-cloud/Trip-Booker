import { Router } from "express";
import { db, tripsTable, routesTable, stationsTable, driversTable, usersTable, bookingsTable, notificationsTable, driverShiftsTable } from "@workspace/db";
import { eq, and, ne, inArray, isNotNull } from "drizzle-orm";

const router = Router();

router.get("/stations", async (_req, res) => {
  try {
    const stations = await db.select().from(stationsTable).orderBy(stationsTable.city, stationsTable.name);
    return res.json(stations);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/routes", async (req, res) => {
  try {
    const { activeShiftsOnly } = req.query as { activeShiftsOnly?: string };

    const routeFields = {
      id: routesTable.id,
      name: routesTable.name,
      fromCity: routesTable.fromCity,
      toCity: routesTable.toCity,
      price: routesTable.price,
      durationMinutes: routesTable.durationMinutes,
      loadingMinutes: routesTable.loadingMinutes,
      fromStationId: routesTable.fromStationId,
      toStationId: routesTable.toStationId,
    };

    if (activeShiftsOnly === "1" || activeShiftsOnly === "true") {
      // Only return routes that have at least one active driver shift
      const activeShiftRows = await db
        .selectDistinct({ routeId: driverShiftsTable.routeId })
        .from(driverShiftsTable)
        .where(and(eq(driverShiftsTable.status, "active"), isNotNull(driverShiftsTable.routeId)));

      const routeIds = activeShiftRows.map(r => r.routeId).filter(Boolean) as number[];
      if (routeIds.length === 0) return res.json([]);

      const routes = await db
        .select(routeFields)
        .from(routesTable)
        .where(and(eq(routesTable.active, true), inArray(routesTable.id, routeIds)))
        .orderBy(routesTable.fromCity, routesTable.toCity);
      return res.json(routes);
    }

    const routes = await db
      .select(routeFields)
      .from(routesTable)
      .where(eq(routesTable.active, true))
      .orderBy(routesTable.fromCity, routesTable.toCity);
    return res.json(routes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const { from, to } = req.query as { from?: string; to?: string };

    const allTrips = await db
      .select({
        id: tripsTable.id,
        departureTime: tripsTable.departureTime,
        arrivalTime: tripsTable.arrivalTime,
        shiftPeriod: tripsTable.shiftPeriod,
        vehicleLabel: tripsTable.vehicleLabel,
        direction: tripsTable.direction,
        status: tripsTable.status,
        totalSeats: tripsTable.totalSeats,
        routeId: tripsTable.routeId,
        driverId: tripsTable.driverId,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
        durationMinutes: routesTable.durationMinutes,
        loadingMinutes: routesTable.loadingMinutes,
        driverName: usersTable.name,
        driverPhone: usersTable.phone,
        vehicleNumber: driversTable.vehicleNumber,
      })
      .from(tripsTable)
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .leftJoin(driversTable, eq(tripsTable.driverId, driversTable.id))
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .where(inArray(tripsTable.status, ["scheduled", "active"]));

    const filtered = allTrips.filter((t) => {
      if (!from && !to) return true;
      const fc = (t.fromCity ?? "").toLowerCase();
      const tc = (t.toCity ?? "").toLowerCase();
      const fromQ = (from ?? "").toLowerCase();
      const toQ = (to ?? "").toLowerCase();
      return (!from || fc.includes(fromQ)) && (!to || tc.includes(toQ));
    });

    const withBookings = await Promise.all(
      filtered.map(async (trip) => {
        const bookings = await db
          .select({ seats: bookingsTable.seats })
          .from(bookingsTable)
          .where(and(eq(bookingsTable.tripId, trip.id), eq(bookingsTable.status, "confirmed")));
        const bookedSeats = bookings.reduce((sum, b) => sum + b.seats, 0);
        return { ...trip, bookedSeats, availableSeats: (trip.totalSeats ?? 14) - bookedSeats };
      })
    );

    return res.json(withBookings.sort((a, b) => a.departureTime.localeCompare(b.departureTime)));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/driver/:driverId", async (req, res) => {
  try {
    const driverId = parseInt(req.params.driverId);
    if (isNaN(driverId)) return res.status(400).json({ error: "Invalid driver id" });

    const trips = await db
      .select({
        id: tripsTable.id,
        departureDate: tripsTable.departureDate,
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
        vehicleLabel: tripsTable.vehicleLabel,
        shiftRequestId: tripsTable.shiftRequestId,
      })
      .from(tripsTable)
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .where(and(eq(tripsTable.driverId, driverId), ne(tripsTable.status, "cancelled")))
      .orderBy(tripsTable.departureDate, tripsTable.departureTime);

    const withBookings = await Promise.all(
      trips.map(async (trip) => {
        const bookings = await db
          .select({
            id: bookingsTable.id,
            seats: bookingsTable.seats,
            seatNumbers: bookingsTable.seatNumbers,
            totalPrice: bookingsTable.totalPrice,
            status: bookingsTable.status,
            confirmedByDriver: bookingsTable.confirmedByDriver,
            paymentMethod: bookingsTable.paymentMethod,
            paymentStatus: bookingsTable.paymentStatus,
            bookingCode: bookingsTable.bookingCode,
            riderId: bookingsTable.riderId,
            riderName: usersTable.name,
            riderPhone: usersTable.phone,
          })
          .from(bookingsTable)
          .leftJoin(usersTable, eq(bookingsTable.riderId, usersTable.id))
          .where(and(eq(bookingsTable.tripId, trip.id), ne(bookingsTable.status, "cancelled")));
        const bookedSeats = bookings.filter(b => b.status === "confirmed" || b.status === "boarded").reduce((sum, b) => sum + b.seats, 0);
        return { ...trip, bookedSeats, availableSeats: (trip.totalSeats ?? 14) - bookedSeats, bookings };
      })
    );

    return res.json(withBookings);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const tripId = parseInt(req.params.id);
    if (isNaN(tripId)) return res.status(400).json({ error: "Invalid trip id" });

    const [trip] = await db
      .select({
        id: tripsTable.id,
        departureTime: tripsTable.departureTime,
        arrivalTime: tripsTable.arrivalTime,
        shiftPeriod: tripsTable.shiftPeriod,
        vehicleLabel: tripsTable.vehicleLabel,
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
        driverId: tripsTable.driverId,
        driverUserId: driversTable.userId,
        driverName: usersTable.name,
        driverPhone: usersTable.phone,
        vehicleNumber: driversTable.vehicleNumber,
      })
      .from(tripsTable)
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .leftJoin(driversTable, eq(tripsTable.driverId, driversTable.id))
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .where(eq(tripsTable.id, tripId))
      .limit(1);

    if (!trip) return res.status(404).json({ error: "Trip not found" });

    const bookings = await db
      .select({
        id: bookingsTable.id,
        seats: bookingsTable.seats,
        seatNumbers: bookingsTable.seatNumbers,
        riderId: bookingsTable.riderId,
        totalPrice: bookingsTable.totalPrice,
        status: bookingsTable.status,
        confirmedByDriver: bookingsTable.confirmedByDriver,
        paymentMethod: bookingsTable.paymentMethod,
        paymentStatus: bookingsTable.paymentStatus,
        bookingCode: bookingsTable.bookingCode,
        riderName: usersTable.name,
        riderPhone: usersTable.phone,
      })
      .from(bookingsTable)
      .leftJoin(usersTable, eq(bookingsTable.riderId, usersTable.id))
      .where(and(eq(bookingsTable.tripId, tripId), ne(bookingsTable.status, "cancelled")));

    const bookedSeats = bookings.filter(b => b.status === "confirmed" || b.status === "boarded").reduce((sum, b) => sum + b.seats, 0);
    const takenSeatNums = bookings.filter(b => b.status !== "cancelled").flatMap((b) =>
      b.seatNumbers ? b.seatNumbers.split(",").map(Number).filter(Boolean) : []
    );

    return res.json({ ...trip, bookedSeats, availableSeats: (trip.totalSeats ?? 14) - bookedSeats, takenSeatNums, bookings });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const tripId = parseInt(req.params.id);
    if (isNaN(tripId)) return res.status(400).json({ error: "Invalid trip id" });

    const { status } = req.body;
    const allowed = ["scheduled", "confirmed", "in_progress", "active", "arrived", "completed", "cancelled"] as const;
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${allowed.join(", ")}` });
    }

    const [trip] = await db
      .update(tripsTable)
      .set({ status })
      .where(eq(tripsTable.id, tripId))
      .returning();

    if (!trip) return res.status(404).json({ error: "Trip not found" });

    if (status === "cancelled") {
      const bookings = await db
        .select({ riderId: bookingsTable.riderId, id: bookingsTable.id })
        .from(bookingsTable)
        .where(and(eq(bookingsTable.tripId, tripId), ne(bookingsTable.status, "cancelled")));

      await db.update(bookingsTable).set({ status: "cancelled" }).where(eq(bookingsTable.tripId, tripId));

      const [route] = await db
        .select({ name: routesTable.name, fromCity: routesTable.fromCity, toCity: routesTable.toCity })
        .from(routesTable)
        .where(eq(routesTable.id, trip.routeId))
        .limit(1);

      await Promise.all(
        bookings.map((b) =>
          db.insert(notificationsTable).values({
            userId: b.riderId,
            title: "Trip Cancelled",
            titleAr: "تم إلغاء الرحلة",
            body: `Your trip on ${route?.name ?? `${route?.fromCity} → ${route?.toCity}`} at ${trip.departureTime} has been cancelled. Please book an alternative.`,
            type: "system",
            read: false,
          })
        )
      );
    }

    if (status === "arrived") {
      const bookings = await db
        .select({ riderId: bookingsTable.riderId })
        .from(bookingsTable)
        .where(and(eq(bookingsTable.tripId, tripId), eq(bookingsTable.status, "confirmed")));

      const [route] = await db
        .select({ name: routesTable.name, toCity: routesTable.toCity })
        .from(routesTable)
        .where(eq(routesTable.id, trip.routeId))
        .limit(1);

      await Promise.all(
        bookings.map((b) =>
          db.insert(notificationsTable).values({
            userId: b.riderId,
            title: "Your trip has arrived",
            titleAr: "تم الوصول",
            body: `Your driver has arrived at ${route?.toCity ?? "the destination"}. Please rate your trip.`,
            type: "system",
            read: false,
          })
        )
      );

      if (trip.driverId) {
        const [driver] = await db.select({ totalTrips: driversTable.totalTrips }).from(driversTable).where(eq(driversTable.id, trip.driverId)).limit(1);
        if (driver) {
          await db.update(driversTable).set({ totalTrips: (driver.totalTrips ?? 0) + 1 }).where(eq(driversTable.id, trip.driverId));
        }
      }
    }

    return res.json({ trip });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// GET /trips/:id/report — full trip report for driver (all bookings + payment info + stats)
router.get("/:id/report", async (req, res) => {
  try {
    const tripId = parseInt(req.params.id);
    if (isNaN(tripId)) return res.status(400).json({ error: "Invalid trip id" });

    const [trip] = await db
      .select({
        id: tripsTable.id,
        departureTime: tripsTable.departureTime,
        arrivalTime: tripsTable.arrivalTime,
        status: tripsTable.status,
        totalSeats: tripsTable.totalSeats,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
        durationMinutes: routesTable.durationMinutes,
        vehicleLabel: tripsTable.vehicleLabel,
        shiftPeriod: tripsTable.shiftPeriod,
      })
      .from(tripsTable)
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .where(eq(tripsTable.id, tripId))
      .limit(1);

    if (!trip) return res.status(404).json({ error: "Trip not found" });

    const bookings = await db
      .select({
        id: bookingsTable.id,
        seats: bookingsTable.seats,
        seatNumbers: bookingsTable.seatNumbers,
        totalPrice: bookingsTable.totalPrice,
        status: bookingsTable.status,
        confirmedByDriver: bookingsTable.confirmedByDriver,
        paymentMethod: bookingsTable.paymentMethod,
        paymentStatus: bookingsTable.paymentStatus,
        bookingCode: bookingsTable.bookingCode,
        createdAt: bookingsTable.createdAt,
        riderId: bookingsTable.riderId,
        riderName: usersTable.name,
        riderPhone: usersTable.phone,
      })
      .from(bookingsTable)
      .leftJoin(usersTable, eq(bookingsTable.riderId, usersTable.id))
      .where(eq(bookingsTable.tripId, tripId))
      .orderBy(bookingsTable.createdAt);

    const activeBookings = bookings.filter(b => b.status !== "cancelled");
    const cancelledBookings = bookings.filter(b => b.status === "cancelled");
    const bookedSeats = activeBookings.reduce((sum, b) => sum + b.seats, 0);
    const totalEarnings = activeBookings.reduce((sum, b) => sum + b.totalPrice, 0);

    const paymentBreakdown = activeBookings.reduce<Record<string, { count: number; total: number }>>((acc, b) => {
      const method = b.paymentMethod ?? "cash";
      if (!acc[method]) acc[method] = { count: 0, total: 0 };
      acc[method].count += 1;
      acc[method].total += b.totalPrice;
      return acc;
    }, {});

    const boardedCount = activeBookings.filter(b => b.status === "boarded" || b.confirmedByDriver).length;
    const notCheckedIn = activeBookings.filter(b => b.status === "confirmed" && !b.confirmedByDriver).length;
    const noShowCount = activeBookings.filter(b => b.status === "no_show").length;

    return res.json({
      trip,
      stats: {
        totalSeats: trip.totalSeats,
        bookedSeats,
        availableSeats: (trip.totalSeats ?? 14) - bookedSeats,
        totalRiders: activeBookings.length,
        boardedCount,
        notCheckedIn,
        noShowCount,
        cancelledCount: cancelledBookings.length,
        totalEarnings,
        paymentBreakdown,
      },
      bookings: activeBookings,
      cancelledBookings,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /trips/:id/bookings/:bookingId/status — driver updates booking status (boarded, no_show, etc.)
router.patch("/:id/bookings/:bookingId/status", async (req, res) => {
  try {
    const bookingId = parseInt(req.params.bookingId);
    if (isNaN(bookingId)) return res.status(400).json({ error: "Invalid booking id" });

    const { status } = req.body;
    const allowed = ["confirmed", "boarded", "no_show", "completed"] as const;
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${allowed.join(", ")}` });
    }

    const confirmedByDriver = status === "boarded" || status === "confirmed";
    const [booking] = await db
      .update(bookingsTable)
      .set({ status, confirmedByDriver })
      .where(eq(bookingsTable.id, bookingId))
      .returning();

    if (!booking) return res.status(404).json({ error: "Booking not found" });
    return res.json({ booking });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /trips/:id/driver-confirm — driver confirms readiness for a trip
router.patch("/:id/driver-confirm", async (req, res) => {
  try {
    const tripId = parseInt(req.params.id);
    if (isNaN(tripId)) return res.status(400).json({ error: "Invalid trip id" });

    const [trip] = await db
      .update(tripsTable)
      .set({ driverConfirmedAt: new Date(), status: "confirmed" })
      .where(eq(tripsTable.id, tripId))
      .returning();

    if (!trip) return res.status(404).json({ error: "Trip not found" });

    const [route] = await db
      .select({ name: routesTable.name, fromCity: routesTable.fromCity, toCity: routesTable.toCity })
      .from(routesTable)
      .where(eq(routesTable.id, trip.routeId))
      .limit(1);

    const bookings = await db
      .select({ riderId: bookingsTable.riderId })
      .from(bookingsTable)
      .where(and(eq(bookingsTable.tripId, tripId), eq(bookingsTable.status, "confirmed")));

    const routeName = route?.name ?? `${route?.fromCity} → ${route?.toCity}`;
    await Promise.all(
      bookings.map(b =>
        db.insert(notificationsTable).values({
          userId: b.riderId,
          title: "Driver is Ready — Departure Soon",
          titleAr: "السائق جاهز — الانطلاق قريبًا",
          body: `Your driver has confirmed departure for ${routeName} at ${trip.departureTime}. Please be at the pickup point on time.`,
          type: "system",
          read: false,
        })
      )
    );

    return res.json({ trip, notified: bookings.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

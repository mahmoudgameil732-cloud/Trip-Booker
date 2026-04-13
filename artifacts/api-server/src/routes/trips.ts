import { Router } from "express";
import { db, tripsTable, routesTable, stationsTable, driversTable, usersTable, bookingsTable, notificationsTable } from "@workspace/db";
import { eq, and, ne } from "drizzle-orm";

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

router.get("/routes", async (_req, res) => {
  try {
    const routes = await db
      .select({
        id: routesTable.id,
        name: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
        durationMinutes: routesTable.durationMinutes,
        loadingMinutes: routesTable.loadingMinutes,
        fromStationId: routesTable.fromStationId,
        toStationId: routesTable.toStationId,
      })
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
      .where(and(
        ne(tripsTable.status, "cancelled"),
        ne(tripsTable.status, "hidden" as any),
      ));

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
      .orderBy(tripsTable.departureTime);

    const withBookings = await Promise.all(
      trips.map(async (trip) => {
        const bookings = await db
          .select({
            id: bookingsTable.id,
            seats: bookingsTable.seats,
            seatNumbers: bookingsTable.seatNumbers,
            totalPrice: bookingsTable.totalPrice,
            status: bookingsTable.status,
            riderId: bookingsTable.riderId,
            riderName: usersTable.name,
            riderPhone: usersTable.phone,
          })
          .from(bookingsTable)
          .leftJoin(usersTable, eq(bookingsTable.riderId, usersTable.id))
          .where(and(eq(bookingsTable.tripId, trip.id), eq(bookingsTable.status, "confirmed")));
        const bookedSeats = bookings.reduce((sum, b) => sum + b.seats, 0);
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
        riderName: usersTable.name,
        riderPhone: usersTable.phone,
      })
      .from(bookingsTable)
      .leftJoin(usersTable, eq(bookingsTable.riderId, usersTable.id))
      .where(and(eq(bookingsTable.tripId, tripId), eq(bookingsTable.status, "confirmed")));

    const bookedSeats = bookings.reduce((sum, b) => sum + b.seats, 0);
    const takenSeatNums = bookings.flatMap((b) =>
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
    const allowed = ["active", "arrived", "completed", "cancelled"] as const;
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: "status must be one of: active, arrived, completed, cancelled" });
    }

    const [trip] = await db
      .update(tripsTable)
      .set({ status })
      .where(eq(tripsTable.id, tripId))
      .returning();

    if (!trip) return res.status(404).json({ error: "Trip not found" });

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

export default router;

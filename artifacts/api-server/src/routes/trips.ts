import { Router } from "express";
import { db, tripsTable, routesTable, stationsTable, driversTable, usersTable, bookingsTable } from "@workspace/db";
import { eq, and, or, ilike } from "drizzle-orm";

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
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
        durationMinutes: routesTable.durationMinutes,
        loadingMinutes: routesTable.loadingMinutes,
        driverName: usersTable.name,
      })
      .from(tripsTable)
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .leftJoin(driversTable, eq(tripsTable.driverId, driversTable.id))
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .where(eq(tripsTable.status, "scheduled"));

    const filtered = allTrips.filter((t) => {
      if (!from && !to) return true;
      const fc = (t.fromCity ?? "").toLowerCase();
      const tc = (t.toCity ?? "").toLowerCase();
      const fromQ = (from ?? "").toLowerCase();
      const toQ = (to ?? "").toLowerCase();
      const forwardMatch = (!from || fc.includes(fromQ)) && (!to || tc.includes(toQ));
      const reverseMatch = (!from || tc.includes(fromQ)) && (!to || fc.includes(toQ));
      return forwardMatch || reverseMatch;
    });

    const withBookings = await Promise.all(
      filtered.map(async (trip) => {
        const bookings = await db
          .select({ seats: bookingsTable.seats, seatNumbers: bookingsTable.seatNumbers })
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
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
        durationMinutes: routesTable.durationMinutes,
        loadingMinutes: routesTable.loadingMinutes,
        driverName: usersTable.name,
        driverPhone: usersTable.phone,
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
        seats: bookingsTable.seats,
        seatNumbers: bookingsTable.seatNumbers,
        riderName: usersTable.name,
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
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
      })
      .from(tripsTable)
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .where(eq(tripsTable.driverId, driverId));

    const withBookings = await Promise.all(
      trips.map(async (trip) => {
        const bookings = await db
          .select({
            id: bookingsTable.id,
            seats: bookingsTable.seats,
            seatNumbers: bookingsTable.seatNumbers,
            totalPrice: bookingsTable.totalPrice,
            status: bookingsTable.status,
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

export default router;

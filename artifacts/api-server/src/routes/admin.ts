import { Router } from "express";
import { db, usersTable, driversTable, bookingsTable, tripsTable, routesTable, stationsTable, queueTable, notificationsTable, driverShiftRequestsTable, shiftTemplatesTable, driverShiftsTable } from "@workspace/db";
import { eq, count, and, desc, or, ilike, inArray } from "drizzle-orm";
import { generateTripsFromTemplate, toMinutes, toHHMM } from "./shift-templates";

const router = Router();

const ADMINS: Record<string, { password: string; name: string }> = {
  "admin@moasla.com": { password: "admin123", name: "Moasla Admin" },
  "mahmoudgameil732@gmail.com": { password: "123456", name: "Mahmoud Gameil" },
};

function calcArrivalTime(departureTime: string, travelMinutes: number, loadingMinutes: number): string {
  const [h, m] = departureTime.split(":").map(Number);
  const totalMinutes = (h * 60 + m) + travelMinutes + loadingMinutes;
  const arrH = Math.floor(totalMinutes / 60) % 24;
  const arrM = totalMinutes % 60;
  return `${String(arrH).padStart(2, "0")}:${String(arrM).padStart(2, "0")}`;
}

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const key = (email ?? "").toLowerCase().trim();
  const admin = ADMINS[key];
  if (admin && admin.password === password) {
    return res.json({ success: true, token: "admin_token_2024", admin: { name: admin.name, email: key, role: "super_admin" } });
  }
  return res.status(401).json({ error: "Invalid admin credentials" });
});

router.get("/stats", async (_req, res) => {
  try {
    const [totalUsers] = await db.select({ count: count() }).from(usersTable);
    const [totalRiders] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.role, "rider"));
    const [totalDrivers] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.role, "driver"));
    const [totalTrips] = await db.select({ count: count() }).from(tripsTable);
    const [totalBookings] = await db.select({ count: count() }).from(bookingsTable);
    const [confirmedBookings] = await db.select({ count: count() }).from(bookingsTable).where(eq(bookingsTable.status, "confirmed"));
    const [totalRoutes] = await db.select({ count: count() }).from(routesTable);
    const [pendingDrivers] = await db.select({ count: count() }).from(driversTable).where(eq(driversTable.approved, false));
    const [approvedDrivers] = await db.select({ count: count() }).from(driversTable).where(eq(driversTable.approved, true));
    const [activeTrips] = await db.select({ count: count() }).from(tripsTable).where(inArray(tripsTable.status, ["scheduled", "active"]));

    const bookingsWithPrice = await db.select({ totalPrice: bookingsTable.totalPrice }).from(bookingsTable).where(eq(bookingsTable.status, "confirmed"));
    const totalRevenue = bookingsWithPrice.reduce((s, b) => s + b.totalPrice, 0);

    return res.json({
      totalUsers: totalUsers.count,
      totalRiders: totalRiders.count,
      totalDrivers: totalDrivers.count,
      totalTrips: totalTrips.count,
      totalBookings: totalBookings.count,
      confirmedBookings: confirmedBookings.count,
      totalRoutes: totalRoutes.count,
      pendingDrivers: pendingDrivers.count,
      approvedDrivers: approvedDrivers.count,
      activeTrips: activeTrips.count,
      totalRevenue,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ─── STATIONS ──────────────────────────────────────────────────────────────

router.get("/stations", async (_req, res) => {
  try {
    const stations = await db.select().from(stationsTable).orderBy(stationsTable.city, stationsTable.name);
    return res.json(stations);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/stations", async (req, res) => {
  try {
    const { name, city } = req.body;
    if (!name || !city) return res.status(400).json({ error: "name and city are required" });
    const [station] = await db.insert(stationsTable).values({ name: name.trim(), city: city.trim() }).returning();
    return res.status(201).json(station);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/stations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const { name, city } = req.body;
    const [station] = await db.update(stationsTable).set({ name: name?.trim(), city: city?.trim() }).where(eq(stationsTable.id, id)).returning();
    if (!station) return res.status(404).json({ error: "Station not found" });
    return res.json(station);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/stations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    await db.delete(stationsTable).where(eq(stationsTable.id, id));
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ─── ROUTES ────────────────────────────────────────────────────────────────

router.get("/routes", async (_req, res) => {
  try {
    const routes = await db.select({
      id: routesTable.id,
      name: routesTable.name,
      fromCity: routesTable.fromCity,
      toCity: routesTable.toCity,
      fromStationId: routesTable.fromStationId,
      toStationId: routesTable.toStationId,
      price: routesTable.price,
      durationMinutes: routesTable.durationMinutes,
      loadingMinutes: routesTable.loadingMinutes,
      active: routesTable.active,
      fromStationName: stationsTable.name,
    })
    .from(routesTable)
    .leftJoin(stationsTable, eq(routesTable.fromStationId, stationsTable.id));
    return res.json(routes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/routes", async (req, res) => {
  try {
    const { name, fromCity, toCity, fromStationId, toStationId, price, durationMinutes, loadingMinutes } = req.body;
    if (!fromCity || !toCity || !price || !durationMinutes) {
      return res.status(400).json({ error: "fromCity, toCity, price, and durationMinutes are required" });
    }
    const routeName = name || `${fromCity} ↔ ${toCity}`;
    const [route] = await db.insert(routesTable).values({
      name: routeName,
      fromCity: fromCity.trim(),
      toCity: toCity.trim(),
      fromStationId: fromStationId ?? null,
      toStationId: toStationId ?? null,
      price: parseInt(price),
      durationMinutes: parseInt(durationMinutes),
      loadingMinutes: parseInt(loadingMinutes ?? 15),
      active: true,
    }).returning();
    return res.status(201).json(route);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/routes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const { name, fromCity, toCity, fromStationId, toStationId, price, durationMinutes, loadingMinutes, active } = req.body;
    const update: Record<string, unknown> = {};
    if (name !== undefined) update.name = name;
    if (fromCity !== undefined) update.fromCity = fromCity;
    if (toCity !== undefined) update.toCity = toCity;
    if (fromStationId !== undefined) update.fromStationId = fromStationId;
    if (toStationId !== undefined) update.toStationId = toStationId;
    if (price !== undefined) update.price = parseInt(price);
    if (durationMinutes !== undefined) update.durationMinutes = parseInt(durationMinutes);
    if (loadingMinutes !== undefined) update.loadingMinutes = parseInt(loadingMinutes);
    if (active !== undefined) update.active = active;
    const [route] = await db.update(routesTable).set(update).where(eq(routesTable.id, id)).returning();
    if (!route) return res.status(404).json({ error: "Route not found" });
    return res.json(route);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/routes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    await db.delete(routesTable).where(eq(routesTable.id, id));
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ─── TRIPS / SCHEDULE ──────────────────────────────────────────────────────

router.get("/trips", async (_req, res) => {
  try {
    const trips = await db
      .select({
        id: tripsTable.id,
        departureDate: tripsTable.departureDate,
        departureTime: tripsTable.departureTime,
        arrivalTime: tripsTable.arrivalTime,
        shiftPeriod: tripsTable.shiftPeriod,
        vehicleLabel: tripsTable.vehicleLabel,
        direction: tripsTable.direction,
        status: tripsTable.status,
        totalSeats: tripsTable.totalSeats,
        createdAt: tripsTable.createdAt,
        routeId: tripsTable.routeId,
        driverId: tripsTable.driverId,
        shiftRequestId: tripsTable.shiftRequestId,
        shiftTemplateId: tripsTable.shiftTemplateId,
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
      .orderBy(tripsTable.departureTime);

    const withBookings = await Promise.all(trips.map(async t => {
      const [bc] = await db
        .select({ cnt: count() })
        .from(bookingsTable)
        .where(and(eq(bookingsTable.tripId, t.id), eq(bookingsTable.status, "confirmed")));
      const bookedSeats = Number(bc?.cnt ?? 0);
      return { ...t, bookedSeats, availableSeats: (t.totalSeats ?? 14) - bookedSeats };
    }));

    return res.json(withBookings);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/trips", async (req, res) => {
  try {
    const { routeId, departureDate, departureTime, shiftPeriod, vehicleLabel, direction, totalSeats } = req.body;
    if (!routeId || !departureTime) {
      return res.status(400).json({ error: "routeId and departureTime are required" });
    }

    const [route] = await db.select().from(routesTable).where(eq(routesTable.id, parseInt(routeId))).limit(1);
    if (!route) return res.status(404).json({ error: "Route not found" });

    const arrivalTime = calcArrivalTime(departureTime, route.durationMinutes, route.loadingMinutes);
    const [trip] = await db.insert(tripsTable).values({
      routeId: parseInt(routeId),
      departureDate: departureDate ?? null,
      departureTime,
      arrivalTime,
      shiftPeriod: shiftPeriod ?? "morning",
      vehicleLabel: vehicleLabel ?? null,
      direction: direction ?? "forward",
      status: "scheduled",
      totalSeats: parseInt(totalSeats ?? 14),
    }).returning();
    return res.status(201).json(trip);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/trips/generate-shift", async (req, res) => {
  try {
    const { routeId, shiftPeriod, vehicles, tripsPerVehicle, firstDeparture, totalSeats } = req.body;
    if (!routeId || !vehicles || !tripsPerVehicle || !firstDeparture) {
      return res.status(400).json({ error: "routeId, vehicles, tripsPerVehicle, firstDeparture required" });
    }

    const [route] = await db.select().from(routesTable).where(eq(routesTable.id, parseInt(routeId))).limit(1);
    if (!route) return res.status(404).json({ error: "Route not found" });

    const numVehicles = parseInt(vehicles);
    const numTrips = parseInt(tripsPerVehicle);
    const seats = parseInt(totalSeats ?? 14);

    const roundTripMinutes = (route.durationMinutes + route.loadingMinutes) * 2;
    const created = [];

    for (let v = 0; v < numVehicles; v++) {
      const vehicleLabel = `Vehicle ${v + 1}`;
      const [startH, startM] = firstDeparture.split(":").map(Number);
      let currentMinutes = startH * 60 + startM + v * Math.ceil(roundTripMinutes / numVehicles);

      for (let t = 0; t < numTrips; t++) {
        const depH = Math.floor(currentMinutes / 60) % 24;
        const depM = currentMinutes % 60;
        const depTime = `${String(depH).padStart(2, "0")}:${String(depM).padStart(2, "0")}`;
        const arrTime = calcArrivalTime(depTime, route.durationMinutes, route.loadingMinutes);

        const direction = t % 2 === 0 ? "forward" : "return";
        const [trip] = await db.insert(tripsTable).values({
          routeId: parseInt(routeId),
          departureTime: depTime,
          arrivalTime: arrTime,
          shiftPeriod: shiftPeriod ?? "morning",
          vehicleLabel,
          direction,
          status: "scheduled",
          totalSeats: seats,
        }).returning();
        created.push(trip);

        currentMinutes += route.durationMinutes + route.loadingMinutes;
      }
    }

    return res.status(201).json({ created: created.length, trips: created });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/trips/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const { status, departureTime, arrivalTime, shiftPeriod, vehicleLabel, direction, totalSeats } = req.body;

    let computedArrival = arrivalTime;
    if (departureTime && !arrivalTime) {
      const [trip] = await db.select({ routeId: tripsTable.routeId }).from(tripsTable).where(eq(tripsTable.id, id)).limit(1);
      if (trip) {
        const [route] = await db.select().from(routesTable).where(eq(routesTable.id, trip.routeId)).limit(1);
        if (route) computedArrival = calcArrivalTime(departureTime, route.durationMinutes, route.loadingMinutes);
      }
    }

    const update: Record<string, unknown> = {};
    if (status !== undefined) update.status = status;
    if (departureTime !== undefined) update.departureTime = departureTime;
    if (computedArrival !== undefined) update.arrivalTime = computedArrival;
    if (shiftPeriod !== undefined) update.shiftPeriod = shiftPeriod;
    if (vehicleLabel !== undefined) update.vehicleLabel = vehicleLabel;
    if (direction !== undefined) update.direction = direction;
    if (totalSeats !== undefined) update.totalSeats = parseInt(totalSeats);

    const [trip] = await db.update(tripsTable).set(update).where(eq(tripsTable.id, id)).returning();
    if (!trip) return res.status(404).json({ error: "Trip not found" });
    return res.json(trip);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/trips/clear-old", async (req, res) => {
  try {
    const activeShiftDriverIds = await db
      .select({ driverId: driverShiftsTable.driverId, routeId: driverShiftsTable.routeId })
      .from(driverShiftsTable)
      .where(eq(driverShiftsTable.status, "active"));

    const activeDriverRoutes = activeShiftDriverIds.map(r => `${r.driverId}-${r.routeId}`);

    const allTrips = await db
      .select({ id: tripsTable.id, driverId: tripsTable.driverId, routeId: tripsTable.routeId, status: tripsTable.status })
      .from(tripsTable);

    const toDelete = allTrips.filter(trip => {
      if (trip.status === "completed" || trip.status === "cancelled") return true;
      const key = `${trip.driverId}-${trip.routeId}`;
      return !activeDriverRoutes.includes(key);
    });

    if (toDelete.length === 0) {
      return res.json({ deleted: 0, message: "No old trips to clear" });
    }

    const ids = toDelete.map(t => t.id);
    // Null out activeTripId in driver_shifts first (FK constraint)
    await db.update(driverShiftsTable)
      .set({ activeTripId: null })
      .where(inArray(driverShiftsTable.activeTripId, ids));
    // Delete bookings linked to these trips (FK constraint)
    await db.delete(bookingsTable).where(inArray(bookingsTable.tripId, ids));
    await db.delete(tripsTable).where(inArray(tripsTable.id, ids));

    return res.json({ deleted: ids.length, message: `Cleared ${ids.length} old trips` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/trips/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    await db.delete(tripsTable).where(eq(tripsTable.id, id));
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ─── EXISTING ROUTES ───────────────────────────────────────────────────────

router.get("/drivers", async (_req, res) => {
  try {
    const drivers = await db
      .select({
        id: driversTable.id,
        userId: driversTable.userId,
        vehicleType: driversTable.vehicleType,
        vehicleNumber: driversTable.vehicleNumber,
        station: driversTable.station,
        shift: driversTable.shift,
        approved: driversTable.approved,
        rating: driversTable.rating,
        totalTrips: driversTable.totalTrips,
        name: usersTable.name,
        phone: usersTable.phone,
        email: usersTable.email,
        createdAt: usersTable.createdAt,
      })
      .from(driversTable)
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .orderBy(desc(usersTable.createdAt));
    return res.json(drivers);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/drivers/:id/approve", async (req, res) => {
  try {
    const driverId = parseInt(req.params.id);
    const { approved } = req.body;
    if (isNaN(driverId)) return res.status(400).json({ error: "Invalid driver id" });
    const [driver] = await db.update(driversTable).set({ approved }).where(eq(driversTable.id, driverId)).returning();
    if (approved) {
      await db.insert(notificationsTable).values({
        userId: driver.userId,
        title: "Account Approved",
        titleAr: "تم قبول حسابك",
        body: "Congratulations! Your driver account has been approved.",
        type: "approval",
        read: false,
      });
    }
    return res.json({ driver });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/riders", async (_req, res) => {
  try {
    const riders = await db.select().from(usersTable).where(eq(usersTable.role, "rider")).orderBy(desc(usersTable.createdAt));
    const ridersWithBookings = await Promise.all(
      riders.map(async (r) => {
        const [{ count: bookingCount }] = await db.select({ count: count() }).from(bookingsTable).where(eq(bookingsTable.riderId, r.id));
        return { ...r, totalBookings: bookingCount };
      })
    );
    return res.json(ridersWithBookings);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bookings", async (_req, res) => {
  try {
    const bookings = await db
      .select({
        id: bookingsTable.id,
        seats: bookingsTable.seats,
        totalPrice: bookingsTable.totalPrice,
        status: bookingsTable.status,
        createdAt: bookingsTable.createdAt,
        riderName: usersTable.name,
        riderPhone: usersTable.phone,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        departureTime: tripsTable.departureTime,
        arrivalTime: tripsTable.arrivalTime,
      })
      .from(bookingsTable)
      .leftJoin(usersTable, eq(bookingsTable.riderId, usersTable.id))
      .leftJoin(tripsTable, eq(bookingsTable.tripId, tripsTable.id))
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .orderBy(desc(bookingsTable.createdAt));
    return res.json(bookings);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// ─── SHIFT REQUESTS ────────────────────────────────────────────────────────

router.get("/shift-requests", async (_req, res) => {
  try {
    const requests = await db
      .select({
        id: driverShiftRequestsTable.id,
        status: driverShiftRequestsTable.status,
        shiftPeriod: driverShiftRequestsTable.shiftPeriod,
        firstDeparture: driverShiftRequestsTable.firstDeparture,
        tripsPerDay: driverShiftRequestsTable.tripsPerDay,
        totalSeats: driverShiftRequestsTable.totalSeats,
        notes: driverShiftRequestsTable.notes,
        createdAt: driverShiftRequestsTable.createdAt,
        approvedAt: driverShiftRequestsTable.approvedAt,
        driverId: driverShiftRequestsTable.driverId,
        routeId: driverShiftRequestsTable.routeId,
        driverName: usersTable.name,
        driverPhone: usersTable.phone,
        vehicleType: driversTable.vehicleType,
        vehicleNumber: driversTable.vehicleNumber,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        durationMinutes: routesTable.durationMinutes,
        loadingMinutes: routesTable.loadingMinutes,
        price: routesTable.price,
      })
      .from(driverShiftRequestsTable)
      .leftJoin(driversTable, eq(driverShiftRequestsTable.driverId, driversTable.id))
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .leftJoin(routesTable, eq(driverShiftRequestsTable.routeId, routesTable.id))
      .orderBy(desc(driverShiftRequestsTable.createdAt));
    return res.json(requests);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/shift-requests/:id/approve", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    // Optional: admin can assign a template at approval time
    const { shiftTemplateId: templateIdFromBody } = req.body;

    const [sr] = await db
      .select()
      .from(driverShiftRequestsTable)
      .where(eq(driverShiftRequestsTable.id, id))
      .limit(1);
    if (!sr) return res.status(404).json({ error: "Shift request not found" });
    if (sr.status !== "pending") return res.status(400).json({ error: "Request is not pending" });

    const [route] = await db.select().from(routesTable).where(eq(routesTable.id, sr.routeId)).limit(1);
    if (!route) return res.status(404).json({ error: "Route not found" });

    const [driver] = await db
      .select({ userId: driversTable.userId })
      .from(driversTable)
      .where(eq(driversTable.id, sr.driverId))
      .limit(1);

    // Resolve template: prefer body > request > fallback to manual
    const resolvedTemplateId = templateIdFromBody ?? sr.shiftTemplateId ?? null;
    let template: typeof shiftTemplatesTable.$inferSelect | null = null;
    if (resolvedTemplateId) {
      const [t] = await db
        .select()
        .from(shiftTemplatesTable)
        .where(eq(shiftTemplatesTable.id, resolvedTemplateId))
        .limit(1);
      template = t ?? null;
    }

    const createdTrips = [];

    if (template) {
      // Use template equation
      const tripDefs = generateTripsFromTemplate(template, toMinutes, toHHMM);
      for (const tripDef of tripDefs) {
        const [trip] = await db.insert(tripsTable).values({
          routeId: sr.routeId,
          driverId: sr.driverId,
          shiftRequestId: sr.id,
          shiftTemplateId: template.id,
          departureTime: tripDef.departureTime,
          arrivalTime: tripDef.arrivalTime,
          shiftPeriod: template.shiftPeriod,
          vehicleLabel: `Driver Vehicle`,
          direction: tripDef.direction,
          status: "scheduled",
          totalSeats: template.totalSeats,
        }).returning();
        createdTrips.push(trip);
      }
    } else {
      // Fallback: manual params from the shift request
      const tripMinutes = route.durationMinutes + route.loadingMinutes;
      for (let t = 0; t < sr.tripsPerDay; t++) {
        const totalMin = toMinutes(sr.firstDeparture) + t * tripMinutes;
        const arrTotalMin = totalMin + route.durationMinutes;
        const direction = t % 2 === 0 ? "forward" : "return";
        const [trip] = await db.insert(tripsTable).values({
          routeId: sr.routeId,
          driverId: sr.driverId,
          shiftRequestId: sr.id,
          departureTime: toHHMM(totalMin),
          arrivalTime: toHHMM(arrTotalMin),
          shiftPeriod: sr.shiftPeriod,
          vehicleLabel: `Driver Vehicle`,
          direction,
          status: "scheduled",
          totalSeats: sr.totalSeats,
        }).returning();
        createdTrips.push(trip);
      }
    }

    const [updated] = await db
      .update(driverShiftRequestsTable)
      .set({
        status: "approved",
        approvedAt: new Date(),
        shiftTemplateId: resolvedTemplateId ?? undefined,
      })
      .where(eq(driverShiftRequestsTable.id, id))
      .returning();

    if (driver) {
      await db.insert(notificationsTable).values({
        userId: driver.userId,
        title: "Shift Request Approved!",
        titleAr: "تم قبول طلب الشيفت!",
        body: `Your shift request for ${route.name} has been approved. ${createdTrips.length} trips have been assigned to you.`,
        type: "approval",
        read: false,
      });
    }

    return res.json({ request: updated, tripsCreated: createdTrips.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/shift-requests/:id/reject", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const { notes } = req.body;

    const [sr] = await db
      .select()
      .from(driverShiftRequestsTable)
      .where(eq(driverShiftRequestsTable.id, id))
      .limit(1);
    if (!sr) return res.status(404).json({ error: "Shift request not found" });

    const [driver] = await db
      .select({ userId: driversTable.userId })
      .from(driversTable)
      .where(eq(driversTable.id, sr.driverId))
      .limit(1);

    const [updated] = await db
      .update(driverShiftRequestsTable)
      .set({ status: "rejected", notes: notes ?? sr.notes })
      .where(eq(driverShiftRequestsTable.id, id))
      .returning();

    if (driver) {
      await db.insert(notificationsTable).values({
        userId: driver.userId,
        title: "Shift Request Rejected",
        titleAr: "تم رفض طلب الشيفت",
        body: `Your shift request has been rejected. ${notes ? `Reason: ${notes}` : "Please contact your admin for details."}`,
        type: "approval",
        read: false,
      });
    }

    return res.json({ request: updated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/queue", async (_req, res) => {
  try {
    const queue = await db
      .select({
        id: queueTable.id,
        position: queueTable.position,
        status: queueTable.status,
        station: queueTable.station,
        joinedAt: queueTable.joinedAt,
        driverName: usersTable.name,
        driverPhone: usersTable.phone,
        vehicleType: driversTable.vehicleType,
        vehicleNumber: driversTable.vehicleNumber,
      })
      .from(queueTable)
      .leftJoin(driversTable, eq(queueTable.driverId, driversTable.id))
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .orderBy(queueTable.position);
    return res.json(queue);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

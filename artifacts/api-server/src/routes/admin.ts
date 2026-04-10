import { Router } from "express";
import { db, usersTable, driversTable, bookingsTable, tripsTable, routesTable, queueTable, notificationsTable } from "@workspace/db";
import { eq, count, and, desc } from "drizzle-orm";

const router = Router();

const ADMINS: Record<string, { password: string; name: string }> = {
  "admin@moasla.com": { password: "admin123", name: "Moasla Admin" },
  "mahmoudgameil732@gmail.com": { password: "123456", name: "Mahmoud Gameil" },
};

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
    const [activeQueue] = await db.select({ count: count() }).from(queueTable).where(eq(queueTable.status, "in_queue"));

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
      activeQueue: activeQueue.count,
      totalRevenue,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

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
        body: "Congratulations! Your driver account has been approved. You can now start taking trips.",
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
    const riders = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.role, "rider"))
      .orderBy(desc(usersTable.createdAt));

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

router.get("/trips", async (_req, res) => {
  try {
    const trips = await db
      .select({
        id: tripsTable.id,
        departureTime: tripsTable.departureTime,
        status: tripsTable.status,
        totalSeats: tripsTable.totalSeats,
        createdAt: tripsTable.createdAt,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        price: routesTable.price,
        driverName: usersTable.name,
      })
      .from(tripsTable)
      .leftJoin(routesTable, eq(tripsTable.routeId, routesTable.id))
      .leftJoin(driversTable, eq(tripsTable.driverId, driversTable.id))
      .leftJoin(usersTable, eq(driversTable.userId, usersTable.id))
      .orderBy(desc(tripsTable.createdAt));
    return res.json(trips);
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

router.get("/routes", async (_req, res) => {
  try {
    const routes = await db.select().from(routesTable);
    return res.json(routes);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

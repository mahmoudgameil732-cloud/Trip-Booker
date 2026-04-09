import { Router } from "express";
import { db, usersTable, driversTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword } from "../lib/hash";

const router = Router();

router.post("/signup", async (req, res) => {
  try {
    const { name, phone, email, password, role, vehicleType, station, shift } = req.body;
    if (!name || !phone || !password || !role) {
      return res.status(400).json({ error: "name, phone, password, and role are required" });
    }

    const existing = await db.select().from(usersTable).where(eq(usersTable.phone, phone)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: "An account with this phone number already exists" });
    }

    const passwordHash = hashPassword(password);
    const [user] = await db.insert(usersTable).values({
      name,
      phone,
      email: email ?? null,
      passwordHash,
      role,
    }).returning();

    let driverRecord = null;
    if (role === "driver") {
      const vNum = "#" + Math.floor(1000 + Math.random() * 8999);
      const [driver] = await db.insert(driversTable).values({
        userId: user.id,
        vehicleType: vehicleType ?? "microbus",
        vehicleNumber: vNum,
        station: station ?? "Ramses Square Central",
        shift: shift ?? "morning",
        approved: false,
      }).returning();
      driverRecord = driver;
    }

    return res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
      driver: driverRecord,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/role", async (req, res) => {
  try {
    const { userId, phone, role, vehicleType, station, shift } = req.body;
    if (!userId || !phone || !role) {
      return res.status(400).json({ error: "userId, phone, and role are required" });
    }
    if (role !== "rider" && role !== "driver") {
      return res.status(400).json({ error: "role must be 'rider' or 'driver'" });
    }

    const [verified] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);

    if (!verified || verified.phone !== phone) {
      return res.status(403).json({ error: "Forbidden: identity verification failed" });
    }

    const [user] = await db
      .update(usersTable)
      .set({ role })
      .where(eq(usersTable.id, userId))
      .returning();

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    let driverRecord = null;
    if (role === "driver") {
      const existing = await db.select().from(driversTable).where(eq(driversTable.userId, userId)).limit(1);
      if (existing.length === 0) {
        const vNum = "#" + Math.floor(1000 + Math.random() * 8999);
        const [driver] = await db.insert(driversTable).values({
          userId: user.id,
          vehicleType: vehicleType ?? "microbus",
          vehicleNumber: vNum,
          station: station ?? "Ramses Square Central",
          shift: shift ?? "morning",
          approved: false,
        }).returning();
        driverRecord = driver;
      } else {
        driverRecord = existing[0];
      }
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
      driver: driverRecord,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ error: "phone and password are required" });
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.phone, phone)).limit(1);
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    let driverRecord = null;
    if (user.role === "driver") {
      const [driver] = await db.select().from(driversTable).where(eq(driversTable.userId, user.id)).limit(1);
      driverRecord = driver ?? null;
    }

    return res.json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
      },
      driver: driverRecord,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

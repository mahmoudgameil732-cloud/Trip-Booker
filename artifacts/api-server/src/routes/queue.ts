import { Router } from "express";
import { db, queueTable, driversTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

router.post("/join", async (req, res) => {
  try {
    const { driverId, station } = req.body;
    if (!driverId || !station) return res.status(400).json({ error: "driverId and station required" });

    const existing = await db.select().from(queueTable).where(
      and(eq(queueTable.driverId, driverId), eq(queueTable.status, "in_queue"))
    ).limit(1);
    if (existing.length > 0) return res.json({ queue: existing[0], message: "Already in queue" });

    const currentQueue = await db.select().from(queueTable).where(
      and(eq(queueTable.station, station), eq(queueTable.status, "in_queue"))
    );
    const position = currentQueue.length + 1;

    const [entry] = await db.insert(queueTable).values({
      driverId,
      station,
      position,
      status: "in_queue",
    }).returning();

    return res.status(201).json({ queue: entry, totalDrivers: position });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:driverId/status", async (req, res) => {
  try {
    const driverId = parseInt(req.params.driverId);
    const { status } = req.body;
    if (isNaN(driverId) || !status) return res.status(400).json({ error: "Invalid request" });

    const [entry] = await db
      .update(queueTable)
      .set({ status })
      .where(eq(queueTable.driverId, driverId))
      .returning();

    return res.json({ queue: entry });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:driverId", async (req, res) => {
  try {
    const driverId = parseInt(req.params.driverId);
    if (isNaN(driverId)) return res.status(400).json({ error: "Invalid driver id" });

    await db.delete(queueTable).where(eq(queueTable.driverId, driverId));
    return res.json({ message: "Removed from queue" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/station/:station", async (req, res) => {
  try {
    const { station } = req.params;
    const queue = await db.select().from(queueTable).where(
      and(eq(queueTable.station, decodeURIComponent(station)), eq(queueTable.status, "in_queue"))
    );
    return res.json(queue);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

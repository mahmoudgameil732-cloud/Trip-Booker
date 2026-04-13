import { Router } from "express";
import { db, routeSystemsTable, routesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { routeId, shiftType } = req.query as { routeId?: string; shiftType?: string };

    let query = db
      .select({
        id: routeSystemsTable.id,
        routeId: routeSystemsTable.routeId,
        name: routeSystemsTable.name,
        departureTime: routeSystemsTable.departureTime,
        shiftType: routeSystemsTable.shiftType,
        isActive: routeSystemsTable.isActive,
        createdAt: routeSystemsTable.createdAt,
        routeName: routesTable.name,
      })
      .from(routeSystemsTable)
      .leftJoin(routesTable, eq(routeSystemsTable.routeId, routesTable.id))
      .$dynamic();

    const conditions = [];
    if (routeId) conditions.push(eq(routeSystemsTable.routeId, parseInt(routeId)));
    if (shiftType) conditions.push(eq(routeSystemsTable.shiftType, shiftType));

    if (conditions.length > 0) {
      query = query.where(conditions.length === 1 ? conditions[0] : and(...conditions));
    }

    const systems = await query.orderBy(routeSystemsTable.departureTime);
    return res.json(systems);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { routeId, name, departureTime, shiftType } = req.body;
    if (!routeId || !name || !departureTime || !shiftType) {
      return res.status(400).json({ error: "routeId, name, departureTime, and shiftType are required" });
    }

    const existing = await db
      .select({ id: routeSystemsTable.id })
      .from(routeSystemsTable)
      .where(eq(routeSystemsTable.routeId, parseInt(routeId)));

    if (existing.length >= 4) {
      return res.status(400).json({ error: "Maximum 4 systems allowed per route" });
    }

    const [system] = await db
      .insert(routeSystemsTable)
      .values({
        routeId: parseInt(routeId),
        name: name.trim(),
        departureTime,
        shiftType,
        isActive: true,
      })
      .returning();

    return res.status(201).json({ system });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const { name, departureTime, shiftType, isActive } = req.body;
    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name.trim();
    if (departureTime !== undefined) updates.departureTime = departureTime;
    if (shiftType !== undefined) updates.shiftType = shiftType;
    if (isActive !== undefined) updates.isActive = isActive;

    const [updated] = await db
      .update(routeSystemsTable)
      .set(updates)
      .where(eq(routeSystemsTable.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: "System not found" });
    return res.json({ system: updated });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    await db.delete(routeSystemsTable).where(eq(routeSystemsTable.id, id));
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

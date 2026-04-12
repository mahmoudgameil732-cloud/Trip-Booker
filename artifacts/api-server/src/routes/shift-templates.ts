import { Router } from "express";
import { db, shiftTemplatesTable, routesTable, driverShiftRequestsTable, tripsTable } from "@workspace/db";
import { eq, desc, count, and } from "drizzle-orm";

const router = Router();

// Shared trip-generation logic from a template
export function generateTripsFromTemplate(template: {
  firstDepartureTime: string;
  outboundDurationMinutes: number;
  returnDurationMinutes: number;
  loadingDurationMinutes: number;
  intervalMinutes: number;
  systemCount: number;
  roundTripCount: number;
}, toMinutes: (hhmm: string) => number, toHHMM: (totalMin: number) => string) {
  const trips: { departureTime: string; arrivalTime: string; direction: "forward" | "return" }[] = [];
  const startMin = toMinutes(template.firstDepartureTime);
  const {
    outboundDurationMinutes: outMin,
    returnDurationMinutes: retMin,
    loadingDurationMinutes: loadMin,
    intervalMinutes: intMin,
    systemCount,
    roundTripCount,
  } = template;

  const cycleLen = outMin + loadMin + retMin + loadMin;

  for (let s = 0; s < systemCount; s++) {
    const systemStart = startMin + s * intMin;
    for (let r = 0; r < roundTripCount; r++) {
      const forwardDep = systemStart + r * cycleLen;
      const forwardArr = forwardDep + outMin;
      const returnDep = forwardArr + loadMin;
      const returnArr = returnDep + retMin;
      trips.push({ departureTime: toHHMM(forwardDep), arrivalTime: toHHMM(forwardArr), direction: "forward" });
      trips.push({ departureTime: toHHMM(returnDep), arrivalTime: toHHMM(returnArr), direction: "return" });
    }
  }
  return trips;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function toHHMM(totalMin: number): string {
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// GET /admin/shift-templates — list all (supports ?routeId=X&activeOnly=1)
router.get("/", async (req, res) => {
  try {
    const { routeId, activeOnly } = req.query as { routeId?: string; activeOnly?: string };
    const conditions = [];
    if (routeId) conditions.push(eq(shiftTemplatesTable.routeId, parseInt(routeId)));
    if (activeOnly === "1" || activeOnly === "true") conditions.push(eq(shiftTemplatesTable.isActive, true));

    const templates = await db
      .select({
        id: shiftTemplatesTable.id,
        name: shiftTemplatesTable.name,
        routeId: shiftTemplatesTable.routeId,
        shiftPeriod: shiftTemplatesTable.shiftPeriod,
        firstDepartureTime: shiftTemplatesTable.firstDepartureTime,
        outboundDurationMinutes: shiftTemplatesTable.outboundDurationMinutes,
        returnDurationMinutes: shiftTemplatesTable.returnDurationMinutes,
        loadingDurationMinutes: shiftTemplatesTable.loadingDurationMinutes,
        intervalMinutes: shiftTemplatesTable.intervalMinutes,
        systemCount: shiftTemplatesTable.systemCount,
        roundTripCount: shiftTemplatesTable.roundTripCount,
        totalSeats: shiftTemplatesTable.totalSeats,
        isActive: shiftTemplatesTable.isActive,
        notes: shiftTemplatesTable.notes,
        createdAt: shiftTemplatesTable.createdAt,
        routeName: routesTable.name,
        fromCity: routesTable.fromCity,
        toCity: routesTable.toCity,
        durationMinutes: routesTable.durationMinutes,
        price: routesTable.price,
      })
      .from(shiftTemplatesTable)
      .leftJoin(routesTable, eq(shiftTemplatesTable.routeId, routesTable.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(shiftTemplatesTable.createdAt));
    return res.json(templates);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// POST /admin/shift-templates — create new
router.post("/", async (req, res) => {
  try {
    const {
      name, routeId, shiftPeriod, firstDepartureTime,
      outboundDurationMinutes, returnDurationMinutes, loadingDurationMinutes,
      intervalMinutes, systemCount, roundTripCount, totalSeats, notes,
    } = req.body;

    if (!name || !routeId) return res.status(400).json({ error: "name and routeId are required" });

    const [route] = await db.select({ id: routesTable.id }).from(routesTable).where(eq(routesTable.id, parseInt(routeId))).limit(1);
    if (!route) return res.status(404).json({ error: "Route not found" });

    const [template] = await db.insert(shiftTemplatesTable).values({
      name: name.trim(),
      routeId: parseInt(routeId),
      shiftPeriod: shiftPeriod ?? "morning",
      firstDepartureTime: firstDepartureTime ?? "07:00",
      outboundDurationMinutes: parseInt(outboundDurationMinutes ?? "45"),
      returnDurationMinutes: parseInt(returnDurationMinutes ?? "45"),
      loadingDurationMinutes: parseInt(loadingDurationMinutes ?? "15"),
      intervalMinutes: parseInt(intervalMinutes ?? "30"),
      systemCount: parseInt(systemCount ?? "5"),
      roundTripCount: parseInt(roundTripCount ?? "1"),
      totalSeats: parseInt(totalSeats ?? "14"),
      notes: notes ?? null,
      isActive: true,
    }).returning();

    return res.status(201).json({ template });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /admin/shift-templates/:id — update
router.patch("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const {
      name, routeId, shiftPeriod, firstDepartureTime,
      outboundDurationMinutes, returnDurationMinutes, loadingDurationMinutes,
      intervalMinutes, systemCount, roundTripCount, totalSeats, notes, isActive,
    } = req.body;

    const updates: Record<string, unknown> = {};
    if (name !== undefined) updates.name = name;
    if (routeId !== undefined) updates.routeId = parseInt(routeId);
    if (shiftPeriod !== undefined) updates.shiftPeriod = shiftPeriod;
    if (firstDepartureTime !== undefined) updates.firstDepartureTime = firstDepartureTime;
    if (outboundDurationMinutes !== undefined) updates.outboundDurationMinutes = parseInt(outboundDurationMinutes);
    if (returnDurationMinutes !== undefined) updates.returnDurationMinutes = parseInt(returnDurationMinutes);
    if (loadingDurationMinutes !== undefined) updates.loadingDurationMinutes = parseInt(loadingDurationMinutes);
    if (intervalMinutes !== undefined) updates.intervalMinutes = parseInt(intervalMinutes);
    if (systemCount !== undefined) updates.systemCount = parseInt(systemCount);
    if (roundTripCount !== undefined) updates.roundTripCount = parseInt(roundTripCount);
    if (totalSeats !== undefined) updates.totalSeats = parseInt(totalSeats);
    if (notes !== undefined) updates.notes = notes;
    if (isActive !== undefined) updates.isActive = Boolean(isActive);

    const [template] = await db
      .update(shiftTemplatesTable)
      .set(updates)
      .where(eq(shiftTemplatesTable.id, id))
      .returning();

    if (!template) return res.status(404).json({ error: "Template not found" });
    return res.json({ template });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /admin/shift-templates/:id
router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    // Check usage
    const [usage] = await db
      .select({ cnt: count() })
      .from(driverShiftRequestsTable)
      .where(eq(driverShiftRequestsTable.shiftTemplateId, id));

    if (usage && Number(usage.cnt) > 0) {
      return res.status(409).json({ error: `Cannot delete: template is used by ${usage.cnt} shift request(s). Deactivate it instead.` });
    }

    await db.delete(shiftTemplatesTable).where(eq(shiftTemplatesTable.id, id));
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// GET /admin/shift-templates/:id/preview — preview trips that would be generated
router.get("/:id/preview", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid id" });

    const [template] = await db
      .select()
      .from(shiftTemplatesTable)
      .where(eq(shiftTemplatesTable.id, id))
      .limit(1);

    if (!template) return res.status(404).json({ error: "Template not found" });

    const trips = generateTripsFromTemplate(template, toMinutes, toHHMM);
    return res.json({ trips, totalTrips: trips.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;

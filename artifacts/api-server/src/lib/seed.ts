import { db, routesTable, stationsTable, tripsTable, usersTable, driversTable } from "@workspace/db";
import { hashPassword } from "./hash";

export async function seedDatabase() {
  const existingRoutes = await db.select().from(routesTable).limit(1);
  if (existingRoutes.length > 0) return;

  await db.insert(stationsTable).values([
    { name: "Ramses Square Central", city: "Cairo" },
    { name: "Giza Main Station", city: "Cairo" },
    { name: "Heliopolis Transit Hub", city: "Cairo" },
    { name: "Maadi Metro Interchange", city: "Cairo" },
    { name: "October City Terminal", city: "Cairo" },
    { name: "Alexandria Sidi Gaber", city: "Alexandria" },
    { name: "Mansoura Central", city: "Mansoura" },
    { name: "Hurghada Gateway", city: "Hurghada" },
  ]);

  const routes = await db.insert(routesTable).values([
    { name: "Cairo — Alexandria Express", fromCity: "Cairo", toCity: "Alexandria", price: 85, durationMinutes: 150 },
    { name: "Cairo — Hurghada Direct", fromCity: "Cairo", toCity: "Hurghada", price: 140, durationMinutes: 360 },
    { name: "Cairo — Mansoura", fromCity: "Cairo", toCity: "Mansoura", price: 60, durationMinutes: 120 },
    { name: "Alexandria — Cairo Express", fromCity: "Alexandria", toCity: "Cairo", price: 85, durationMinutes: 150 },
    { name: "Cairo — 6th October Express", fromCity: "Cairo", toCity: "6th October", price: 25, durationMinutes: 45 },
    { name: "Giza — Maadi Shuttle", fromCity: "Giza", toCity: "Maadi", price: 15, durationMinutes: 30 },
  ]).returning();

  const demoDriverUser = await db.insert(usersTable).values({
    name: "Ahmed Mansour",
    phone: "+20102345678",
    email: "a.mansour@moasla.com",
    passwordHash: hashPassword("driver123"),
    role: "driver",
  }).returning();

  const demoDriver = await db.insert(driversTable).values({
    userId: demoDriverUser[0].id,
    vehicleType: "microbus",
    vehicleNumber: "#4421",
    station: "Ramses Square Central",
    shift: "morning",
    approved: true,
    totalTrips: 1240,
  }).returning();

  const times = ["08:00 AM", "09:30 AM", "10:30 AM", "12:00 PM", "02:00 PM", "04:00 PM", "06:00 PM"];
  for (const route of routes) {
    for (const time of times.slice(0, 3)) {
      await db.insert(tripsTable).values({
        routeId: route.id,
        driverId: demoDriver[0].id,
        departureTime: time,
        status: "scheduled",
        totalSeats: 14,
      });
    }
  }
}

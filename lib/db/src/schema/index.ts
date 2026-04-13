import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  numeric,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const userRoleEnum = pgEnum("user_role", ["rider", "driver"]);
export const vehicleTypeEnum = pgEnum("vehicle_type", ["microbus", "car"]);
export const shiftEnum = pgEnum("shift_period", ["morning", "afternoon", "night"]);
export const tripStatusEnum = pgEnum("trip_status", ["scheduled", "confirmed", "in_progress", "active", "arrived", "completed", "cancelled"]);
export const bookingStatusEnum = pgEnum("booking_status", ["pending", "confirmed", "cancelled", "completed", "boarded", "no_show"]);
export const queueStatusEnum = pgEnum("queue_status", ["idle", "in_queue", "loading", "departed"]);
export const notifTypeEnum = pgEnum("notif_type", ["queue", "booking", "payment", "system", "approval"]);
export const shiftStatusEnum = pgEnum("shift_status", ["active", "completed", "cancelled"]);
export const shiftRequestStatusEnum = pgEnum("shift_request_status", ["pending", "approved", "rejected"]);

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(),
  email: text("email"),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role"),
  sessionToken: text("session_token"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const driversTable = pgTable("drivers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  vehicleType: vehicleTypeEnum("vehicle_type").notNull().default("microbus"),
  vehicleNumber: text("vehicle_number").notNull().default("#0000"),
  station: text("station").notNull().default("Ramses Square Central"),
  shift: shiftEnum("shift_period").notNull().default("morning"),
  approved: boolean("approved").notNull().default(false),
  rating: numeric("rating", { precision: 3, scale: 1 }).default("0"),
  totalTrips: integer("total_trips").notNull().default(0),
});

export const stationsTable = pgTable("stations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull(),
});

export const routesTable = pgTable("routes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  fromCity: text("from_city").notNull(),
  toCity: text("to_city").notNull(),
  fromStationId: integer("from_station_id").references(() => stationsTable.id),
  toStationId: integer("to_station_id").references(() => stationsTable.id),
  price: integer("price").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  loadingMinutes: integer("loading_minutes").notNull().default(15),
  active: boolean("active").notNull().default(true),
});

export const shiftTemplatesTable = pgTable("shift_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  routeId: integer("route_id").notNull().references(() => routesTable.id),
  shiftPeriod: shiftEnum("shift_period").notNull().default("morning"),
  firstDepartureTime: text("first_departure_time").notNull().default("07:00"),
  outboundDurationMinutes: integer("outbound_duration_minutes").notNull().default(45),
  returnDurationMinutes: integer("return_duration_minutes").notNull().default(45),
  loadingDurationMinutes: integer("loading_duration_minutes").notNull().default(15),
  intervalMinutes: integer("interval_minutes").notNull().default(30),
  systemCount: integer("system_count").notNull().default(5),
  roundTripCount: integer("round_trip_count").notNull().default(1),
  totalSeats: integer("total_seats").notNull().default(14),
  isActive: boolean("is_active").notNull().default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const routeSystemsTable = pgTable("route_systems", {
  id: serial("id").primaryKey(),
  routeId: integer("route_id").notNull().references(() => routesTable.id),
  name: text("name").notNull(),
  departureTime: text("departure_time").notNull(),
  shiftType: text("shift_type").notNull().default("morning"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const driverShiftRequestsTable = pgTable("driver_shift_requests", {
  id: serial("id").primaryKey(),
  driverId: integer("driver_id").notNull().references(() => driversTable.id),
  routeId: integer("route_id").notNull().references(() => routesTable.id),
  shiftTemplateId: integer("shift_template_id").references(() => shiftTemplatesTable.id),
  systemId: integer("system_id").references(() => routeSystemsTable.id),
  shiftPeriod: shiftEnum("shift_period").notNull().default("morning"),
  status: shiftRequestStatusEnum("status").notNull().default("pending"),
  firstDeparture: text("first_departure").notNull().default("07:00"),
  tripsPerDay: integer("trips_per_day").notNull().default(5),
  totalSeats: integer("total_seats").notNull().default(14),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  approvedAt: timestamp("approved_at"),
});

export const tripsTable = pgTable("trips", {
  id: serial("id").primaryKey(),
  routeId: integer("route_id").notNull().references(() => routesTable.id),
  driverId: integer("driver_id").references(() => driversTable.id),
  shiftRequestId: integer("shift_request_id").references(() => driverShiftRequestsTable.id),
  shiftTemplateId: integer("shift_template_id").references(() => shiftTemplatesTable.id),
  departureDate: text("departure_date"),
  departureTime: text("departure_time").notNull(),
  arrivalTime: text("arrival_time"),
  shiftPeriod: text("shift_period"),
  vehicleLabel: text("vehicle_label"),
  direction: text("direction").default("forward"),
  status: tripStatusEnum("status").notNull().default("scheduled"),
  driverConfirmedAt: timestamp("driver_confirmed_at"),
  totalSeats: integer("total_seats").notNull().default(14),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  riderId: integer("rider_id").notNull().references(() => usersTable.id),
  tripId: integer("trip_id").notNull().references(() => tripsTable.id),
  seats: integer("seats").notNull().default(1),
  seatNumbers: text("seat_numbers").notNull().default(""),
  totalPrice: integer("total_price").notNull(),
  status: bookingStatusEnum("status").notNull().default("confirmed"),
  bookingCode: text("booking_code"),
  confirmedByDriver: boolean("confirmed_by_driver").notNull().default(false),
  paymentMethod: text("payment_method").default("cash"),
  paymentStatus: text("payment_status").default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const driverShiftsTable = pgTable("driver_shifts", {
  id: serial("id").primaryKey(),
  driverId: integer("driver_id").notNull().references(() => driversTable.id),
  routeId: integer("route_id").references(() => routesTable.id),
  station: text("station").notNull(),
  shiftPeriod: text("shift_period").notNull().default("morning"),
  status: shiftStatusEnum("status").notNull().default("active"),
  activeTripId: integer("active_trip_id").references(() => tripsTable.id),
  queueStatus: text("queue_status").notNull().default("in_queue"),
  queuePosition: integer("queue_position").notNull().default(1),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"),
});

export const queueTable = pgTable("queue", {
  id: serial("id").primaryKey(),
  driverId: integer("driver_id").notNull().references(() => driversTable.id),
  station: text("station").notNull(),
  position: integer("position").notNull().default(0),
  status: queueStatusEnum("status").notNull().default("in_queue"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  title: text("title").notNull(),
  titleAr: text("title_ar").notNull().default(""),
  body: text("body").notNull(),
  type: notifTypeEnum("type").notNull().default("system"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ratingsTable = pgTable("ratings", {
  id: serial("id").primaryKey(),
  raterId: integer("rater_id").notNull().references(() => usersTable.id),
  rateeId: integer("ratee_id").notNull().references(() => usersTable.id),
  tripId: integer("trip_id").notNull().references(() => tripsTable.id),
  bookingId: integer("booking_id").references(() => bookingsTable.id),
  score: integer("score").notNull(),
  comment: text("comment"),
  raterRole: text("rater_role").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export const insertBookingSchema = createInsertSchema(bookingsTable).omit({ id: true, createdAt: true });
export const insertNotifSchema = createInsertSchema(notificationsTable).omit({ id: true, createdAt: true });

export type User = typeof usersTable.$inferSelect;
export type Driver = typeof driversTable.$inferSelect;
export type Station = typeof stationsTable.$inferSelect;
export type Route = typeof routesTable.$inferSelect;
export type Trip = typeof tripsTable.$inferSelect;
export type Booking = typeof bookingsTable.$inferSelect;
export type DriverShift = typeof driverShiftsTable.$inferSelect;
export type ShiftTemplate = typeof shiftTemplatesTable.$inferSelect;
export type DriverShiftRequest = typeof driverShiftRequestsTable.$inferSelect;
export type Queue = typeof queueTable.$inferSelect;
export type Notification = typeof notificationsTable.$inferSelect;
export type Rating = typeof ratingsTable.$inferSelect;
export type RouteSystem = typeof routeSystemsTable.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertBooking = z.infer<typeof insertBookingSchema>;

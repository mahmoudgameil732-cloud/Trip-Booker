import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import tripsRouter from "./trips";
import bookingsRouter from "./bookings";
// queue router kept in codebase but no longer mounted
import shiftsRouter from "./shifts";
import shiftRequestsRouter from "./shift-requests";
import shiftTemplatesRouter from "./shift-templates";
import notificationsRouter from "./notifications";
import adminRouter from "./admin";
import ratingsRouter from "./ratings";
import routeSystemsRouter from "./route-systems";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/trips", tripsRouter);
router.use("/bookings", bookingsRouter);
// queue route removed — system now uses schedule-based trips
router.use("/shifts", shiftsRouter);
router.use("/shift-requests", shiftRequestsRouter);
router.use("/admin/shift-templates", shiftTemplatesRouter);
router.use("/shift-templates", shiftTemplatesRouter);
router.use("/notifications", notificationsRouter);
router.use("/admin", adminRouter);
router.use("/ratings", ratingsRouter);
router.use("/route-systems", routeSystemsRouter);

export default router;

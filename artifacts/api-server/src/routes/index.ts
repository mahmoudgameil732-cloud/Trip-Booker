import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import tripsRouter from "./trips";
import bookingsRouter from "./bookings";
import queueRouter from "./queue";
import shiftsRouter from "./shifts";
import shiftRequestsRouter from "./shift-requests";
import shiftTemplatesRouter from "./shift-templates";
import notificationsRouter from "./notifications";
import adminRouter from "./admin";
import ratingsRouter from "./ratings";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/trips", tripsRouter);
router.use("/bookings", bookingsRouter);
router.use("/queue", queueRouter);
router.use("/shifts", shiftsRouter);
router.use("/shift-requests", shiftRequestsRouter);
router.use("/admin/shift-templates", shiftTemplatesRouter);
router.use("/shift-templates", shiftTemplatesRouter);
router.use("/notifications", notificationsRouter);
router.use("/admin", adminRouter);
router.use("/ratings", ratingsRouter);

export default router;

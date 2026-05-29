import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import productsRouter from "./products";
import cartRouter from "./cart";
import ordersRouter from "./orders";
import adminRouter from "./admin";
import chatRouter from "./chat";
import settingsRouter from "./settings";
import analyticsRouter from "./analytics";
import uploadRouter from "./upload";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(productsRouter);
router.use(cartRouter);
router.use(ordersRouter);
router.use(adminRouter);
router.use(chatRouter);
router.use(settingsRouter);
router.use(analyticsRouter);
router.use(uploadRouter);

export default router;

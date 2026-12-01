import { Router } from "express";
import { verifyJWT } from "../middlewares/authentication.middleware.js";
import { toggleSubscription, getSubscribedChannels } from "../controllers/subscription.controller.js";

const router = Router();
router.patch("/c/:channelId", verifyJWT, toggleSubscription);
router.get("/channels", verifyJWT, getSubscribedChannels);
export default router;

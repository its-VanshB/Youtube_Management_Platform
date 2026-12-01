import { Router } from "express";
import { verifyJWT } from "../middlewares/authentication.middleware.js";
import { toggleVideoLike, toggleCommentLike, getLikedVideos } from "../controllers/like.controller.js";

const router = Router();
router.patch("/video/:videoId", verifyJWT, toggleVideoLike);
router.patch("/comment/:commentId", verifyJWT, toggleCommentLike);
router.get("/videos", verifyJWT, getLikedVideos);
export default router;

import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT, optionalVerifyJWT } from "../middlewares/authentication.middleware.js";
import {
    getAllVideos,
    getMyVideos,
    publishVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
} from "../controllers/video.controller.js";

const router = Router();
router.get("/", optionalVerifyJWT, getAllVideos);
router.get("/mine", verifyJWT, getMyVideos);
router.post("/", verifyJWT, upload.fields([
    { name: "videoFile", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 }
]), publishVideo);
router.get("/:videoId", optionalVerifyJWT, getVideoById);
router.patch("/:videoId", verifyJWT, upload.single("thumbnail"), updateVideo);
router.delete("/:videoId", verifyJWT, deleteVideo);
router.patch("/:videoId/toggle-publish", verifyJWT, togglePublishStatus);

export default router;

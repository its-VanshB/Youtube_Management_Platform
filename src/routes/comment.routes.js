import { Router } from "express";
import { verifyJWT, optionalVerifyJWT } from "../middlewares/authentication.middleware.js";
import { getVideoComments, addComment, updateComment, deleteComment } from "../controllers/comment.controller.js";

const router = Router();
router.get("/video/:videoId", optionalVerifyJWT, getVideoComments);
router.post("/video/:videoId", verifyJWT, addComment);
router.patch("/:commentId", verifyJWT, updateComment);
router.delete("/:commentId", verifyJWT, deleteComment);

export default router;

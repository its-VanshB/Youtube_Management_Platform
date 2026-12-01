import { Router } from "express";
import { verifyJWT } from "../middlewares/authentication.middleware.js";
import { createPlaylist, getUserPlaylists, getPlaylistById, updatePlaylist, deletePlaylist, addVideoToPlaylist, removeVideoFromPlaylist } from "../controllers/playlist.controller.js";

const router = Router();
router.post("/", verifyJWT, createPlaylist);
router.get("/user/:userId", getUserPlaylists);
router.get("/:playlistId", getPlaylistById);
router.patch("/:playlistId", verifyJWT, updatePlaylist);
router.delete("/:playlistId", verifyJWT, deletePlaylist);
router.patch("/:playlistId/add/:videoId", verifyJWT, addVideoToPlaylist);
router.patch("/:playlistId/remove/:videoId", verifyJWT, removeVideoFromPlaylist);
export default router;

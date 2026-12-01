import { Router } from "express";
import { verifyJWT } from "../middlewares/authentication.middleware.js";
import { createTweet, getAllTweets, getUserTweets, updateTweet, deleteTweet } from "../controllers/tweet.controller.js";

const router = Router();
router.get("/", getAllTweets);
router.post("/", verifyJWT, createTweet);
router.get("/user/:userId", getUserTweets);
router.patch("/:tweetId", verifyJWT, updateTweet);
router.delete("/:tweetId", verifyJWT, deleteTweet);

export default router;

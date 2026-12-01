import mongoose from "mongoose";
import { Tweet } from "../models/tweet.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/api_error.js";
import { ApiResponse } from "../utils/api_response.js";

export const createTweet = asyncHandler(async (req, res) => {
    const content = req.body?.content?.trim();
    if (!content) throw new ApiError(400, "Tweet content is required");

    const tweet = await Tweet.create({ content, owner: req.user._id });
    const populated = await Tweet.findById(tweet._id).populate("owner", "fullname username avatar");
    res.status(201).json(new ApiResponse(201, populated, "Tweet created"));
});

export const getAllTweets = asyncHandler(async (req, res) => {
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 30));
    const tweets = await Tweet.find({})
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate("owner", "fullname username avatar");
    res.status(200).json(new ApiResponse(200, tweets, "Community posts fetched"));
});

export const getUserTweets = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.userId)) throw new ApiError(400, "Invalid user id");
    const tweets = await Tweet.find({ owner: req.params.userId })
        .sort({ createdAt: -1 })
        .populate("owner", "fullname username avatar");
    res.status(200).json(new ApiResponse(200, tweets, "Tweets fetched"));
});

export const updateTweet = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.tweetId)) throw new ApiError(400, "Invalid tweet id");
    const content = req.body?.content?.trim();
    if (!content) throw new ApiError(400, "Tweet content is required");

    const tweet = await Tweet.findOneAndUpdate(
        { _id: req.params.tweetId, owner: req.user._id },
        { content },
        { returnDocument: "after", runValidators: true }
    ).populate("owner", "fullname username avatar");

    if (!tweet) throw new ApiError(404, "Tweet not found or permission denied");
    res.status(200).json(new ApiResponse(200, tweet, "Tweet updated"));
});

export const deleteTweet = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.tweetId)) throw new ApiError(400, "Invalid tweet id");

    const tweet = await Tweet.findOneAndDelete({ _id: req.params.tweetId, owner: req.user._id });
    if (!tweet) throw new ApiError(404, "Tweet not found or permission denied");
    res.status(200).json(new ApiResponse(200, {}, "Tweet deleted"));
});

import mongoose from "mongoose";
import { Like } from "../models/like.model.js";
import { Video } from "../models/video.model.js";
import { Comment } from "../models/comment.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/api_error.js";
import { ApiResponse } from "../utils/api_response.js";

export const toggleVideoLike = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    if (!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const videoExists = await Video.exists({ _id: videoId });
    if (!videoExists) throw new ApiError(404, "Video not found");

    const filter = { video: videoId, likedBy: req.user._id };
    const existing = await Like.findOne(filter);
    if (existing) await existing.deleteOne();
    else await Like.create(filter);

    const isLiked = !existing;
    const likesCount = await Like.countDocuments({ video: videoId });
    res.status(200).json(new ApiResponse(200, { isLiked, likesCount }, isLiked ? "Video liked" : "Video unliked"));
});

export const toggleCommentLike = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    if (!mongoose.isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment id");

    const commentExists = await Comment.exists({ _id: commentId });
    if (!commentExists) throw new ApiError(404, "Comment not found");

    const filter = { comment: commentId, likedBy: req.user._id };
    const existing = await Like.findOne(filter);
    if (existing) await existing.deleteOne();
    else await Like.create(filter);

    const isLiked = !existing;
    const likesCount = await Like.countDocuments({ comment: commentId });
    res.status(200).json(new ApiResponse(200, { isLiked, likesCount }, isLiked ? "Comment liked" : "Comment unliked"));
});

export const getLikedVideos = asyncHandler(async (req, res) => {
    const likes = await Like.find({ likedBy: req.user._id, video: { $ne: null } })
        .sort({ createdAt: -1 })
        .populate({
            path: "video",
            populate: { path: "owner", select: "fullname username avatar" }
        });

    const videos = likes
        .map((like) => like.video)
        .filter((video) => video && (video.isPublished || String(video.owner?._id) === String(req.user._id)));

    res.status(200).json(new ApiResponse(200, videos, "Liked videos fetched"));
});

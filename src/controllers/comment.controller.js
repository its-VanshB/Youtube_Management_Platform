import mongoose from "mongoose";
import { Comment } from "../models/comment.model.js";
import { Video } from "../models/video.model.js";
import { Like } from "../models/like.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/api_error.js";
import { ApiResponse } from "../utils/api_response.js";

export const getVideoComments = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    if (!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
    const currentUserId = req.user?._id ? new mongoose.Types.ObjectId(req.user._id) : null;

    const aggregate = Comment.aggregate([
        { $match: { video: new mongoose.Types.ObjectId(videoId) } },
        { $sort: { createdAt: -1 } },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [{ $project: { fullname: 1, username: 1, avatar: 1 } }]
            }
        },
        {
            $lookup: {
                from: "likes",
                localField: "_id",
                foreignField: "comment",
                as: "likes"
            }
        },
        {
            $addFields: {
                owner: { $first: "$owner" },
                likesCount: { $size: "$likes" },
                isLiked: currentUserId
                    ? { $in: [currentUserId, "$likes.likedBy"] }
                    : false
            }
        },
        { $project: { likes: 0 } }
    ]);

    const comments = await Comment.aggregatePaginate(aggregate, { page: safePage, limit: safeLimit });
    res.status(200).json(new ApiResponse(200, comments, "Comments fetched successfully"));
});

export const addComment = asyncHandler(async (req, res) => {
    const { content } = req.body || {};
    const { videoId } = req.params;
    if (!content?.trim()) throw new ApiError(400, "Comment content is required");
    if (!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const videoExists = await Video.exists({ _id: videoId });
    if (!videoExists) throw new ApiError(404, "Video not found");

    const comment = await Comment.create({
        content: content.trim(),
        video: videoId,
        owner: req.user._id
    });
    const populated = await Comment.findById(comment._id)
        .populate("owner", "fullname username avatar")
        .lean();

    res.status(201).json(
        new ApiResponse(201, { ...populated, likesCount: 0, isLiked: false }, "Comment added successfully")
    );
});

export const updateComment = asyncHandler(async (req, res) => {
    const { content } = req.body || {};
    const { commentId } = req.params;
    if (!mongoose.isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment id");
    if (!content?.trim()) throw new ApiError(400, "Comment content is required");

    const comment = await Comment.findOneAndUpdate(
        { _id: commentId, owner: req.user._id },
        { content: content.trim() },
        { returnDocument: "after", runValidators: true }
    ).populate("owner", "fullname username avatar");

    if (!comment) throw new ApiError(404, "Comment not found or permission denied");
    res.status(200).json(new ApiResponse(200, comment, "Comment updated successfully"));
});

export const deleteComment = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    if (!mongoose.isValidObjectId(commentId)) throw new ApiError(400, "Invalid comment id");

    const comment = await Comment.findOneAndDelete({ _id: commentId, owner: req.user._id });
    if (!comment) throw new ApiError(404, "Comment not found or permission denied");

    await Like.deleteMany({ comment: comment._id });
    res.status(200).json(new ApiResponse(200, {}, "Comment deleted successfully"));
});

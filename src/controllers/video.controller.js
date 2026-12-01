import mongoose from "mongoose";
import { Video } from "../models/video.model.js";
import { User } from "../models/user.model.js";
import { Like } from "../models/like.model.js";
import { Comment } from "../models/comment.model.js";
import { Playlist } from "../models/playlist.model.js";
import { Subscription } from "../models/subscription.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/api_error.js";
import { ApiResponse } from "../utils/api_response.js";
import { uploadOnCloudinary, removeTempFile } from "../utils/cloudinary.js";

const ALLOWED_SORT_FIELDS = new Set(["createdAt", "views", "title"]);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getAllVideos = asyncHandler(async (req, res) => {
    const {
        page = 1,
        limit = 12,
        query = "",
        sortBy = "createdAt",
        sortType = "desc",
        userId
    } = req.query;

    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 12));
    const safeSortBy = ALLOWED_SORT_FIELDS.has(sortBy) ? sortBy : "createdAt";
    const safeSortDir = sortType === "asc" ? 1 : -1;

    const match = { isPublished: true };
    if (query?.trim()) {
        const regex = new RegExp(escapeRegex(query.trim()), "i");
        match.$or = [{ title: regex }, { description: regex }];
    }
    if (userId) {
        if (!mongoose.isValidObjectId(userId)) {
            throw new ApiError(400, "Invalid user id");
        }
        match.owner = new mongoose.Types.ObjectId(userId);
    }

    const pipeline = [
        { $match: match },
        { $sort: { [safeSortBy]: safeSortDir } },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [{ $project: { fullname: 1, username: 1, avatar: 1 } }]
            }
        },
        { $addFields: { owner: { $first: "$owner" } } }
    ];

    const aggregate = Video.aggregate(pipeline);
    const result = await Video.aggregatePaginate(aggregate, { page: safePage, limit: safeLimit });
    res.status(200).json(new ApiResponse(200, result, "Videos fetched successfully"));
});

export const getMyVideos = asyncHandler(async (req, res) => {
    const videos = await Video.find({ owner: req.user._id })
        .sort({ createdAt: -1 })
        .populate("owner", "fullname username avatar")
        .lean();

    const videoIds = videos.map((v) => v._id);
    const [likeCounts, commentCounts] = await Promise.all([
        Like.aggregate([
            { $match: { video: { $in: videoIds } } },
            { $group: { _id: "$video", count: { $sum: 1 } } }
        ]),
        Comment.aggregate([
            { $match: { video: { $in: videoIds } } },
            { $group: { _id: "$video", count: { $sum: 1 } } }
        ])
    ]);

    const likeMap = new Map(likeCounts.map((item) => [String(item._id), item.count]));
    const commentMap = new Map(commentCounts.map((item) => [String(item._id), item.count]));

    const enriched = videos.map((video) => ({
        ...video,
        likesCount: likeMap.get(String(video._id)) || 0,
        commentsCount: commentMap.get(String(video._id)) || 0
    }));

    const totalViews = videos.reduce((sum, v) => sum + (v.views || 0), 0);
    const totalLikes = enriched.reduce((sum, v) => sum + v.likesCount, 0);
    const subscriberCount = await Subscription.countDocuments({ channel: req.user._id });

    res.status(200).json(
        new ApiResponse(
            200,
            {
                videos: enriched,
                stats: {
                    totalVideos: videos.length,
                    publishedVideos: videos.filter((v) => v.isPublished).length,
                    totalViews,
                    totalLikes,
                    subscriberCount
                }
            },
            "Creator studio videos fetched successfully"
        )
    );
});

export const publishVideo = asyncHandler(async (req, res) => {
    const { title, description } = req.body || {};
    const videoPath = req.files?.videoFile?.[0]?.path;
    const thumbnailPath = req.files?.thumbnail?.[0]?.path;

    const cleanup = () => {
        removeTempFile(videoPath);
        removeTempFile(thumbnailPath);
    };

    if (!title?.trim() || !description?.trim()) {
        cleanup();
        throw new ApiError(400, "Title and description are required");
    }
    if (!videoPath || !thumbnailPath) {
        cleanup();
        throw new ApiError(400, "Video and thumbnail files are required");
    }

    const [videoUpload, thumbnailUpload] = await Promise.all([
        uploadOnCloudinary(videoPath),
        uploadOnCloudinary(thumbnailPath)
    ]);

    const videoUrl = videoUpload?.secure_url || videoUpload?.url;
    const thumbnailUrl = thumbnailUpload?.secure_url || thumbnailUpload?.url;
    if (!videoUrl || !thumbnailUrl) {
        throw new ApiError(500, "Media upload failed. Please check Cloudinary configuration.");
    }

    const video = await Video.create({
        videoFile: videoUrl,
        thumbnail: thumbnailUrl,
        title: title.trim(),
        description: description.trim(),
        duration: String(Math.round(videoUpload.duration || 0)),
        owner: req.user._id
    });

    const populated = await Video.findById(video._id).populate("owner", "fullname username avatar");
    res.status(201).json(new ApiResponse(201, populated, "Video published successfully"));
});

export const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params;
    if (!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const accessFilter = req.user?._id
        ? { _id: videoId, $or: [{ isPublished: true }, { owner: req.user._id }] }
        : { _id: videoId, isPublished: true };

    const video = await Video.findOneAndUpdate(
        accessFilter,
        { $inc: { views: 1 } },
        { returnDocument: "after" }
    )
        .populate("owner", "fullname username avatar")
        .lean();

    if (!video) throw new ApiError(404, "Video not found");

    const ownerId = video.owner?._id;

    const [likesCount, userLike, subscriberCount, userSub] = await Promise.all([
        Like.countDocuments({ video: video._id }),
        req.user?._id ? Like.exists({ video: video._id, likedBy: req.user._id }) : null,
        ownerId ? Subscription.countDocuments({ channel: ownerId }) : 0,
        req.user?._id && ownerId
            ? Subscription.exists({ channel: ownerId, subscriber: req.user._id })
            : null
    ]);

    if (req.user?._id) {
        await User.findByIdAndUpdate(req.user._id, {
            $pull: { watchHistory: video._id }
        }).catch(() => {});
        await User.findByIdAndUpdate(req.user._id, {
            $push: { watchHistory: { $each: [video._id], $position: 0, $slice: 100 } }
        }).catch(() => {});
    }

    res.status(200).json(
        new ApiResponse(
            200,
            {
                ...video,
                likesCount,
                isLiked: Boolean(userLike),
                subscriberCount,
                isSubscribed: Boolean(userSub)
            },
            "Video fetched successfully"
        )
    );
});

export const updateVideo = asyncHandler(async (req, res) => {
    const { title, description } = req.body || {};
    const thumbnailPath = req.file?.path;

    if (!mongoose.isValidObjectId(req.params.videoId)) {
        removeTempFile(thumbnailPath);
        throw new ApiError(400, "Invalid video id");
    }

    const video = await Video.findOne({ _id: req.params.videoId, owner: req.user._id });
    if (!video) {
        removeTempFile(thumbnailPath);
        throw new ApiError(404, "Video not found or permission denied");
    }

    if (title?.trim()) video.title = title.trim();
    if (description?.trim()) video.description = description.trim();
    if (thumbnailPath) {
        const uploaded = await uploadOnCloudinary(thumbnailPath);
        const thumbnailUrl = uploaded?.secure_url || uploaded?.url;
        if (!thumbnailUrl) throw new ApiError(500, "Thumbnail upload failed");
        video.thumbnail = thumbnailUrl;
    }

    await video.save();
    const populated = await Video.findById(video._id).populate("owner", "fullname username avatar");
    res.status(200).json(new ApiResponse(200, populated, "Video updated successfully"));
});

export const deleteVideo = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.videoId)) throw new ApiError(400, "Invalid video id");

    const video = await Video.findOneAndDelete({ _id: req.params.videoId, owner: req.user._id });
    if (!video) throw new ApiError(404, "Video not found or permission denied");

    await Promise.all([
        Comment.deleteMany({ video: video._id }),
        Like.deleteMany({ video: video._id }),
        Playlist.updateMany({ videos: video._id }, { $pull: { videos: video._id } }),
        User.updateMany({ watchHistory: video._id }, { $pull: { watchHistory: video._id } })
    ]);

    res.status(200).json(new ApiResponse(200, {}, "Video deleted successfully"));
});

export const togglePublishStatus = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.videoId)) throw new ApiError(400, "Invalid video id");

    const video = await Video.findOne({ _id: req.params.videoId, owner: req.user._id });
    if (!video) throw new ApiError(404, "Video not found or permission denied");

    video.isPublished = !video.isPublished;
    await video.save();
    res.status(200).json(new ApiResponse(200, video, "Publish status updated"));
});

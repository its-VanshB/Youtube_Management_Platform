import { ApiError } from "../utils/api_error.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary, removeTempFile } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/api_response.js";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const getCookieOptions = () => {
    const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? "none" : "lax",
        path: "/"
    };
};

const generateAccessAndRefreshToken = async (userId) => {
    try {
        const user = await User.findById(userId);
        if (!user) throw new Error("User not found");
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (error) {
        console.error("Token generation failed:", error?.message || error);
        throw new ApiError(500, "Something went wrong while generating access and refresh token");
    }
};

const registerUser = asyncHandler(async (req, res) => {
    const { fullname, email, username, password } = req.body || {};
    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverimageLocalPath = req.files?.coverImage?.[0]?.path;

    const cleanupFiles = () => {
        removeTempFile(avatarLocalPath);
        removeTempFile(coverimageLocalPath);
    };

    const normalizedFullname = fullname?.trim();
    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedUsername = username?.trim().toLowerCase();

    if (!normalizedFullname || !normalizedEmail || !password || !normalizedUsername) {
        cleanupFiles();
        throw new ApiError(400, "All fields are required");
    }

    if (password.length < 6) {
        cleanupFiles();
        throw new ApiError(400, "Password must be at least 6 characters");
    }

    const existedUser = await User.findOne({
        $or: [{ username: normalizedUsername }, { email: normalizedEmail }]
    });

    if (existedUser) {
        cleanupFiles();
        throw new ApiError(409, "User with email or username already exists");
    }

    const avatar = avatarLocalPath ? await uploadOnCloudinary(avatarLocalPath) : null;
    const coverimage = coverimageLocalPath ? await uploadOnCloudinary(coverimageLocalPath) : null;

    if (avatarLocalPath && !avatar?.secure_url && !avatar?.url) {
        throw new ApiError(500, "Failed to upload avatar image. Please check Cloudinary configuration.");
    }

    const user = await User.create({
        fullname: normalizedFullname,
        avatar: avatar?.secure_url || avatar?.url || "",
        coverImage: coverimage?.secure_url || coverimage?.url || "",
        email: normalizedEmail,
        password,
        username: normalizedUsername
    });

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id);

    const createdUser = await User.findById(user._id).select("-password -refreshToken");
    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering the user");
    }

    const options = getCookieOptions();

    return res
        .status(201)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(
                201,
                { ...createdUser.toObject(), accessToken, refreshToken },
                "User registered successfully"
            )
        );
});

const loginUser = asyncHandler(async (req, res) => {
    const { email, password, username, identifier } = req.body || {};

    const normalizedIdentifier = identifier?.trim().toLowerCase();
    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedUsername = username?.trim().toLowerCase();

    const conditions = [];
    if (normalizedIdentifier) {
        conditions.push({ email: normalizedIdentifier }, { username: normalizedIdentifier });
    } else {
        if (normalizedUsername) conditions.push({ username: normalizedUsername });
        if (normalizedEmail) conditions.push({ email: normalizedEmail });
    }

    if (!conditions.length) {
        throw new ApiError(400, "Username or email is required");
    }
    if (!password) {
        throw new ApiError(400, "Password is required");
    }

    const existedUser = await User.findOne({ $or: conditions });

    if (!existedUser) {
        throw new ApiError(404, "User does not exist");
    }

    const isPasswordValid = await existedUser.isPasswordCorrect(password);
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid user credentials");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(existedUser._id);
    const loggedInUser = await User.findById(existedUser._id).select("-password -refreshToken");
    const options = getCookieOptions();

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(
                200,
                { user: loggedInUser, accessToken, refreshToken },
                "User logged in successfully"
            )
        );
});

const logOutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        { $unset: { refreshToken: 1 } },
        { returnDocument: "after" }
    );

    const options = getCookieOptions();

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(new ApiResponse(200, {}, "Logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!incomingRefreshToken) {
        throw new ApiError(401, "Unauthorized request");
    }

    try {
        const refreshSecret = process.env.REFRESH_TOKEN_SECRET || process.env.REFRESH_TOKEN_SECCRET;
        const decodedToken = jwt.verify(incomingRefreshToken, refreshSecret);
        const user = await User.findById(decodedToken?._id);

        if (!user) {
            throw new ApiError(401, "Invalid refresh token");
        }

        if (incomingRefreshToken !== user.refreshToken) {
            throw new ApiError(401, "Refresh token is expired or used");
        }

        const options = getCookieOptions();
        const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id);

        return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", refreshToken, options)
            .json(
                new ApiResponse(200, { accessToken, refreshToken }, "Access token refreshed")
            );
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token");
    }
});

const changeCurrentUserPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body || {};

    if (!oldPassword || !newPassword) {
        throw new ApiError(400, "Both current and new passwords are required");
    }
    if (newPassword.length < 6) {
        throw new ApiError(400, "New password must be at least 6 characters");
    }
    if (oldPassword === newPassword) {
        throw new ApiError(400, "New password must be different from current password");
    }

    const user = await User.findById(req.user?._id);
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    if (!isPasswordCorrect) {
        throw new ApiError(400, "Current password is incorrect");
    }

    user.password = newPassword;
    await user.save({ validateBeforeSave: false });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password changed successfully"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
    const { fullname, email } = req.body || {};

    const trimmedFullname = fullname?.trim();
    const trimmedEmail = email?.trim().toLowerCase();

    if (!trimmedFullname && !trimmedEmail) {
        throw new ApiError(400, "At least one field is required");
    }

    if (trimmedEmail) {
        const exists = await User.findOne({
            email: trimmedEmail,
            _id: { $ne: req.user._id }
        });
        if (exists) throw new ApiError(409, "Email is already in use");
    }

    const updates = {};
    if (trimmedFullname) updates.fullname = trimmedFullname;
    if (trimmedEmail) updates.email = trimmedEmail;

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        { $set: updates },
        { returnDocument: "after" }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new ApiResponse(200, user, "Account details updated successfully"));
});

const updateUserAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path;
    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is missing");
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const avatarUrl = avatar?.secure_url || avatar?.url;
    if (!avatarUrl) {
        throw new ApiError(500, "Error while uploading avatar");
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        { $set: { avatar: avatarUrl } },
        { returnDocument: "after" }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new ApiResponse(200, user, "Avatar has been updated"));
});

const updateUserCoverImage = asyncHandler(async (req, res) => {
    const coverimageLocalPath = req.file?.path;
    if (!coverimageLocalPath) {
        throw new ApiError(400, "Cover image is missing");
    }

    const coverImage = await uploadOnCloudinary(coverimageLocalPath);
    const coverUrl = coverImage?.secure_url || coverImage?.url;
    if (!coverUrl) {
        throw new ApiError(500, "Error while uploading cover image");
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        { $set: { coverImage: coverUrl } },
        { returnDocument: "after" }
    ).select("-password -refreshToken");

    return res
        .status(200)
        .json(new ApiResponse(200, user, "Cover image has been updated"));
});

const getUserChannelProfile = asyncHandler(async (req, res) => {
    const { username } = req.params;

    if (!username?.trim()) {
        throw new ApiError(400, "Username is missing");
    }

    const currentUserId = req.user?._id ? new mongoose.Types.ObjectId(req.user._id) : null;

    const channel = await User.aggregate([
        {
            $match: {
                username: username.trim().toLowerCase()
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "channel",
                as: "subscribers"
            }
        },
        {
            $lookup: {
                from: "subscriptions",
                localField: "_id",
                foreignField: "subscriber",
                as: "subscribedTo"
            }
        },
        {
            $lookup: {
                from: "videos",
                let: { ownerId: "$_id" },
                pipeline: [
                    {
                        $match: {
                            $expr: {
                                $and: [
                                    { $eq: ["$owner", "$$ownerId"] },
                                    { $eq: ["$isPublished", true] }
                                ]
                            }
                        }
                    },
                    { $count: "count" }
                ],
                as: "videoStats"
            }
        },
        {
            $addFields: {
                subscriberCount: { $size: "$subscribers" },
                channelsSubscribedToCount: { $size: "$subscribedTo" },
                videosCount: { $ifNull: [{ $first: "$videoStats.count" }, 0] },
                isSubscribed: currentUserId
                    ? { $in: [currentUserId, "$subscribers.subscriber"] }
                    : false
            }
        },
        {
            $project: {
                fullname: 1,
                username: 1,
                avatar: 1,
                coverImage: 1,
                subscriberCount: 1,
                channelsSubscribedToCount: 1,
                videosCount: 1,
                isSubscribed: 1,
                createdAt: 1
            }
        }
    ]);

    if (!channel.length) {
        throw new ApiError(404, "Channel not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, channel[0], "Channel profile fetched successfully"));
});

const getWatchHistory = asyncHandler(async (req, res) => {
    const userDoc = await User.findById(req.user?._id).select("watchHistory").lean();
    const historyIds = (userDoc?.watchHistory || []).map((id) => String(id));

    if (!historyIds.length) {
        return res
            .status(200)
            .json(new ApiResponse(200, [], "Watch history fetched successfully"));
    }

    const user = await User.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(req.user?._id)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "watchHistory",
                foreignField: "_id",
                as: "watchHistory",
                pipeline: [
                    {
                        $lookup: {
                            from: "users",
                            localField: "owner",
                            foreignField: "_id",
                            as: "owner",
                            pipeline: [
                                {
                                    $project: {
                                        fullname: 1,
                                        username: 1,
                                        avatar: 1
                                    }
                                }
                            ]
                        }
                    },
                    {
                        $addFields: {
                            owner: { $first: "$owner" }
                        }
                    }
                ]
            }
        }
    ]);

    const videoMap = new Map((user[0]?.watchHistory || []).map((video) => [String(video._id), video]));
    const orderedHistory = historyIds
        .map((id) => videoMap.get(id))
        .filter(Boolean);

    return res
        .status(200)
        .json(new ApiResponse(200, orderedHistory, "Watch history fetched successfully"));
});

export {
    registerUser,
    loginUser,
    logOutUser,
    refreshAccessToken,
    changeCurrentUserPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
};

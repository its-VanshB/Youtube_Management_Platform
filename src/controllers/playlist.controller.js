import mongoose from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { Video } from "../models/video.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/api_error.js";
import { ApiResponse } from "../utils/api_response.js";

export const createPlaylist = asyncHandler(async (req, res) => {
    const { name, description = "" } = req.body || {};
    if (!name?.trim()) throw new ApiError(400, "Playlist name is required");

    const playlist = await Playlist.create({
        name: name.trim(),
        description: String(description).trim(),
        owner: req.user._id,
        videos: []
    });
    res.status(201).json(new ApiResponse(201, playlist, "Playlist created"));
});

export const getUserPlaylists = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, "Invalid user id");

    const playlists = await Playlist.find({ owner: userId })
        .sort({ updatedAt: -1 })
        .populate({
            path: "videos",
            select: "title thumbnail duration views owner isPublished",
            populate: { path: "owner", select: "fullname username avatar" }
        })
        .populate("owner", "fullname username avatar");

    res.status(200).json(new ApiResponse(200, playlists, "Playlists fetched"));
});

export const getPlaylistById = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;
    if (!mongoose.isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist id");

    const playlist = await Playlist.findById(playlistId)
        .populate({
            path: "videos",
            select: "title thumbnail duration views owner createdAt isPublished",
            populate: { path: "owner", select: "fullname username avatar" }
        })
        .populate("owner", "fullname username avatar");

    if (!playlist) throw new ApiError(404, "Playlist not found");
    res.status(200).json(new ApiResponse(200, playlist, "Playlist fetched"));
});

export const updatePlaylist = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;
    if (!mongoose.isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist id");

    const updates = {};
    if (req.body?.name?.trim()) updates.name = req.body.name.trim();
    if (req.body?.description !== undefined) updates.description = String(req.body.description).trim();

    if (!Object.keys(updates).length) {
        throw new ApiError(400, "At least one field is required to update");
    }

    const playlist = await Playlist.findOneAndUpdate(
        { _id: playlistId, owner: req.user._id },
        updates,
        { returnDocument: "after", runValidators: true }
    );
    if (!playlist) throw new ApiError(404, "Playlist not found or permission denied");
    res.status(200).json(new ApiResponse(200, playlist, "Playlist updated"));
});

export const deletePlaylist = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;
    if (!mongoose.isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist id");

    const playlist = await Playlist.findOneAndDelete({ _id: playlistId, owner: req.user._id });
    if (!playlist) throw new ApiError(404, "Playlist not found or permission denied");
    res.status(200).json(new ApiResponse(200, {}, "Playlist deleted"));
});

export const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;
    if (!mongoose.isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist id");
    if (!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const videoExists = await Video.exists({ _id: videoId });
    if (!videoExists) throw new ApiError(404, "Video not found");

    const playlist = await Playlist.findOneAndUpdate(
        { _id: playlistId, owner: req.user._id },
        { $addToSet: { videos: videoId } },
        { returnDocument: "after" }
    );
    if (!playlist) throw new ApiError(404, "Playlist not found or permission denied");
    res.status(200).json(new ApiResponse(200, playlist, "Video added to playlist"));
});

export const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;
    if (!mongoose.isValidObjectId(playlistId)) throw new ApiError(400, "Invalid playlist id");
    if (!mongoose.isValidObjectId(videoId)) throw new ApiError(400, "Invalid video id");

    const playlist = await Playlist.findOneAndUpdate(
        { _id: playlistId, owner: req.user._id },
        { $pull: { videos: videoId } },
        { returnDocument: "after" }
    );
    if (!playlist) throw new ApiError(404, "Playlist not found or permission denied");
    res.status(200).json(new ApiResponse(200, playlist, "Video removed from playlist"));
});

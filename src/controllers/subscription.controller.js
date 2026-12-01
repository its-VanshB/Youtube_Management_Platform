import mongoose from "mongoose";
import { Subscription } from "../models/subscription.model.js";
import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/api_error.js";
import { ApiResponse } from "../utils/api_response.js";

export const toggleSubscription = asyncHandler(async (req, res) => {
    const { channelId } = req.params;
    if (!mongoose.isValidObjectId(channelId)) throw new ApiError(400, "Invalid channel id");
    if (channelId === String(req.user._id)) throw new ApiError(400, "You cannot subscribe to yourself");

    const channelExists = await User.exists({ _id: channelId });
    if (!channelExists) throw new ApiError(404, "Channel not found");

    const filter = { subscriber: req.user._id, channel: channelId };
    const existing = await Subscription.findOne(filter);
    if (existing) await existing.deleteOne();
    else await Subscription.create(filter);

    const subscriberCount = await Subscription.countDocuments({ channel: channelId });
    res.status(200).json(
        new ApiResponse(
            200,
            { isSubscribed: !existing, subscriberCount },
            existing ? "Unsubscribed" : "Subscribed"
        )
    );
});

export const getSubscribedChannels = asyncHandler(async (req, res) => {
    const subscriptions = await Subscription.find({ subscriber: req.user._id })
        .sort({ createdAt: -1 })
        .populate("channel", "fullname username avatar coverImage")
        .lean();

    const channels = subscriptions.map((item) => item.channel).filter(Boolean);
    const channelIds = channels.map((ch) => ch._id);

    const counts = await Subscription.aggregate([
        { $match: { channel: { $in: channelIds } } },
        { $group: { _id: "$channel", count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = channels.map((ch) => ({
        ...ch,
        subscriberCount: countMap.get(String(ch._id)) || 0
    }));

    res.status(200).json(new ApiResponse(200, enriched, "Subscribed channels fetched"));
});

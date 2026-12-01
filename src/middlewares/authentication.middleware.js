import { ApiError } from "../utils/api_error.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

const extractToken = (req) => {
    const header = req.header("Authorization");
    return req.cookies?.accessToken || (header?.startsWith("Bearer ") ? header.slice(7).trim() : null);
};

export const verifyJWT = asyncHandler(async (req, _res, next) => {
    const token = extractToken(req);
    if (!token) throw new ApiError(401, "Unauthorized request");

    try {
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken");
        if (!user) throw new ApiError(401, "Invalid access token");
        req.user = user;
        next();
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid access token");
    }
});

export const optionalVerifyJWT = async (req, _res, next) => {
    const token = extractToken(req);
    if (!token || !process.env.ACCESS_TOKEN_SECRET) {
        req.user = null;
        return next();
    }

    try {
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken");
        req.user = user || null;
    } catch {
        req.user = null;
    }
    return next();
};
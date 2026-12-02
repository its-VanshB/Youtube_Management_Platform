import mongoose from "mongoose";
import { ApiResponse } from "../utils/api_response.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const healthCheck = asyncHandler(async (_req, res) => {
    res.status(200).json(
        new ApiResponse(
            200,
            {
                message: "Server is running",
                dbConfigured: Boolean(process.env.MONGODB_URI),
                dbConnected: mongoose.connection.readyState === 1
            },
            "Everything is Okay in the Healthcheck"
        )
    );
});

export { healthCheck };
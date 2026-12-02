import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import multer from "multer";
import connectDB from "./db/connectDB.js";

import userRouter from "./routes/user.routes.js";
import healthCheckRouter from "./routes/healthCheck.routes.js";
import videoRouter from "./routes/video.routes.js";
import commentRouter from "./routes/comment.routes.js";
import likeRouter from "./routes/like.routes.js";
import playlistRouter from "./routes/playlist.routes.js";
import subscriptionRouter from "./routes/subscription.routes.js";
import tweetRouter from "./routes/tweet.routes.js";

const app = express();
app.set("trust proxy", 1);

const DEFAULT_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://youtubemanagementplatform-frontend.vercel.app"
];

const resolveCorsOrigin = () => {
    const raw = process.env.CORS_ORIGIN?.trim();
    if (!raw) return DEFAULT_ALLOWED_ORIGINS;
    const origins = raw
        .split(",")
        .map((item) => item.trim().replace(/\/+$/, ""))
        .filter(Boolean);
    if (origins.includes("*")) return true;
    return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...origins]));
};

app.use(cors({
    origin: resolveCorsOrigin(),
    credentials: true
}));
app.use(express.json({ limit: "64kb" }));
app.use(express.urlencoded({ extended: true, limit: "64kb" }));
app.use(express.static("public"));
app.use(cookieParser());

app.get(["/", "/api/index"], (_req, res) => {
    res.status(200).json({
        success: true,
        statusCode: 200,
        message: "Streamly API is running",
        data: {
            health: "/api/v1/health-check",
            videos: "/api/v1/videos"
        }
    });
});

app.use("/api/v1/health-check", healthCheckRouter);

app.use("/api/v1", async (_req, res, next) => {
    if (!process.env.VERCEL) return next();
    try {
        await connectDB();
        return next();
    } catch (error) {
        console.error("Database connection failed:", error?.message || error);
        return res.status(503).json({
            success: false,
            statusCode: 503,
            message:
                "Database connection unavailable. Please configure MONGODB_URI in your Vercel environment variables."
        });
    }
});

app.use("/api/v1/users", userRouter);
app.use("/api/v1/videos", videoRouter);
app.use("/api/v1/comments", commentRouter);
app.use("/api/v1/likes", likeRouter);
app.use("/api/v1/playlists", playlistRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);
app.use("/api/v1/tweets", tweetRouter);

app.use((req, res) => {
    res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

app.use((err, _req, res, _next) => {
    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || "Internal server error";
    let errors = err.errors || [];

    if (err instanceof multer.MulterError) {
        statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        message = err.code === "LIMIT_FILE_SIZE"
            ? "Uploaded file is too large (max 250MB)"
            : `Upload error: ${err.message}`;
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        errors = Object.values(err.errors || {}).map((item) => item.message);
        message = errors[0] || "Validation failed";
    } else if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid ${err.path || "identifier"}`;
    } else if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyPattern || {})[0] || "field";
        message = `An account or resource with that ${field} already exists`;
    } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Invalid or expired authentication token";
    }

    res.status(statusCode).json({
        success: false,
        statusCode,
        message,
        errors
    });
});

export { app };

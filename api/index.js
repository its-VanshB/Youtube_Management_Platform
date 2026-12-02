import "dotenv/config";
import connectDB from "../src/db/connectDB.js";
import { app } from "../src/app.js";

export default async function handler(req, res) {
    const url = req.url || "";
    const isPublicHealth =
        url === "/" ||
        url === "/api/index" ||
        url.startsWith("/api/v1/health-check");

    if (!isPublicHealth) {
        try {
            await connectDB();
        } catch (error) {
            console.error("Database connection failed:", error?.message || error);
            return res.status(503).json({
                success: false,
                statusCode: 503,
                message:
                    "Database connection unavailable. Please configure MONGODB_URI in your Vercel project environment variables."
            });
        }
    }

    return app(req, res);
}

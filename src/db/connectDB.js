import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const buildMongoUri = (rawUri) => {
    const trimmed = rawUri.trim();
    try {
        const parsed = new URL(trimmed);
        if (!parsed.pathname || parsed.pathname === "/") {
            parsed.pathname = `/${DB_NAME}`;
        }
        return parsed.toString();
    } catch {
        const [base, query] = trimmed.split("?");
        const cleanBase = base.replace(/\/$/, "");
        return `${cleanBase}/${DB_NAME}${query ? `?${query}` : ""}`;
    }
};

let connectionPromise = null;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is required");
    }

    if (!connectionPromise) {
        const uri = buildMongoUri(process.env.MONGODB_URI);
        connectionPromise = mongoose
            .connect(uri, {
                serverSelectionTimeoutMS: 10000
            })
            .then((connectionInstance) => {
                console.log(
                    `MONGODB connected !! DB HOST: ${connectionInstance.connection.host} / DB: ${connectionInstance.connection.name}`
                );
                return connectionInstance;
            })
            .catch((error) => {
                connectionPromise = null;
                throw error;
            });
    }

    return connectionPromise;
};

export { buildMongoUri };
export default connectDB;

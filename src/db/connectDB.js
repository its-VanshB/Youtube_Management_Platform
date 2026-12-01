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

const connectDB = async () => {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is required");
    }

    const uri = buildMongoUri(process.env.MONGODB_URI);
    const connectionInstance = await mongoose.connect(uri);
    console.log(`MONGODB connected !! DB HOST: ${connectionInstance.connection.host} / DB: ${connectionInstance.connection.name}`);
    return connectionInstance;
};

export { buildMongoUri };
export default connectDB;

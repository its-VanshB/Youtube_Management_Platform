import { v2 as cloudinary } from "cloudinary";
import fs from "fs";

const removeTempFile = (filePath) => {
    if (!filePath) return;
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    } catch {
        // Ignore cleanup failures for temporary files
    }
};

const configureCloudinary = () => {
    const cloud_name = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const api_key = process.env.CLOUDINARY_API_KEY?.trim();
    const api_secret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloud_name || !api_key || !api_secret) {
        return false;
    }

    cloudinary.config({
        cloud_name,
        api_key,
        api_secret,
        secure: true
    });
    return true;
};

const uploadOnCloudinary = async (localFilePath) => {
    if (!localFilePath) return null;

    try {
        if (!configureCloudinary()) {
            console.error("Cloudinary upload failed: missing CLOUDINARY_* environment variables");
            return null;
        }
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto"
        });
        return response;
    } catch (error) {
        console.error("Cloudinary upload failed:", error?.message || error);
        return null;
    } finally {
        removeTempFile(localFilePath);
    }
};

export { uploadOnCloudinary, removeTempFile };

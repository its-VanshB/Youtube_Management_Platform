import multer from "multer";
import path from "path";
import fs from "fs";
import os from "os";

const TEMP_DIR = process.env.VERCEL
    ? path.join(os.tmpdir(), "streamly-uploads")
    : "./public/temp";

const ensureTempDir = () => {
    if (!fs.existsSync(TEMP_DIR)) {
        fs.mkdirSync(TEMP_DIR, { recursive: true });
    }
};

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        ensureTempDir();
        cb(null, TEMP_DIR);
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
        cb(null, `${uniqueSuffix}${path.extname(file.originalname)}`);
    }
});

export const upload = multer({
    storage,
    limits: { fileSize: 250 * 1024 * 1024 }
});

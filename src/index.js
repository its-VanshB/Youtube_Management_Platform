import "dotenv/config";
import connectDB from "./db/connectDB.js";
import { app } from "./app.js";

if (!process.env.VERCEL) {
    connectDB()
        .then(() => {
            const port = process.env.PORT || 8000;
            app.listen(port, () => {
                console.log(`Server is running at http://localhost:${port}`);
            });
        })
        .catch((error) => {
            console.error("MONGO DB connection failed:", error.message);
            process.exit(1);
        });
}

export default app;

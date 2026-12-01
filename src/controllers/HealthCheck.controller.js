import { ApiError } from "../utils/api_error.js";
import { ApiResponse } from "../utils/api_response.js";
import { asyncHandler } from "../utils/asyncHandler.js";


const healthCheck = asyncHandler(
    async(req , res) => {
        res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    {message : "Server is running"},
                    "Everything is Okay in the Healthcheck"
                )
            );
    }
);

export {healthCheck};
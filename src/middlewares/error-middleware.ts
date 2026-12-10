import type { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger";

export function errorMiddleware(err: any, req: Request, res: Response, next: NextFunction) {
    const statusCode = err.status ?? 500;
    const logContext = {
        message: err.message,
        statusCode,
        method: req.method,
        url: req.originalUrl
    };

    if (statusCode >= 500) {
        logger.error("Error in request handling", { ...logContext, stack: err.stack });
    } else {
        logger.warn("Request rejected", logContext);
    }

    res.status(statusCode).json({
        error: statusCode >= 500 ? "Internal error. Check with our support team" : err.message
    });
}
import type { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger";
import { log } from "node:console";

export function errorMiddleware(err: any, req: Request, res: Response, next: NextFunction) {
    const statusCode = err.status ?? 500;

    logger.error("Error in request handling", {
        message: err.message,
        stack: err.stack,
        statusCode,
        method: req.method,
        url: req.originalUrl
    });

    res.status(statusCode).json({
        error: statusCode >= 500 ? "Internal error. Check with our support team" : err.message
    });
}
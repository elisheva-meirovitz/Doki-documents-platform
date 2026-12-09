import { Request, Response, NextFunction } from "express";

export function userAuthMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const userId =  req.get("X-User-Id")?.trim();

    if (!userId) {
        return next(Object.assign(new Error("Missing X-User-Id header"), { status: 401 }));
    }

    req.userId = userId;
    next();
}
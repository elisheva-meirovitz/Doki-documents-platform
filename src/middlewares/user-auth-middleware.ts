import { Request, Response, NextFunction } from "express";

export function userAuthMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const userId =  req.get("X-User-Id");
}
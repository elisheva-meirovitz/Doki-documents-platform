import { Request, Response, NextFunction } from "express";
import { DocumentUpdate } from "../types/document-update-interface";

const badRequest = (message: string) =>
    Object.assign(new Error(message), { status: 400 });

const isString = (value: unknown): value is string => typeof value === "string";

const isNonEmptyString = (value: unknown): value is string =>
    isString(value) && value.trim().length > 0;

export function validateCreateDocument(req: Request, res: Response, next: NextFunction) {
    const { path, title, content } = req.body ?? {};

    if (!isNonEmptyString(path)) {
        return next(badRequest("path is required and must be a non-empty string"));
    }
    if (!isNonEmptyString(title)) {
        return next(badRequest("title is required and must be a non-empty string"));
    }
    if (!isString(content)) {
        return next(badRequest("content is required and must be a string"));
    }

    req.body = { path, title, content };
    next();
}

export function validateUpdateDocument(req: Request, res: Response, next: NextFunction) {
    const { path, title, content } = req.body ?? {};
    const updates: DocumentUpdate = {};

    if (path !== undefined) {
        if (!isNonEmptyString(path)) {
            return next(badRequest("path must be a non-empty string"));
        }
        updates.path = path;
    }
    if (title !== undefined) {
        if (!isNonEmptyString(title)) {
            return next(badRequest("title must be a non-empty string"));
        }
        updates.title = title;
    }
    if (content !== undefined) {
        if (!isString(content)) {
            return next(badRequest("content must be a string"));
        }
        updates.content = content;
    }

    if (Object.keys(updates).length === 0) {
        return next(badRequest("At least one of path, title, content is required"));
    }

    req.body = updates;
    next();
}
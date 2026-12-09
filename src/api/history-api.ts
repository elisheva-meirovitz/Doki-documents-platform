import { type Request, type Response, Router } from "express";
import { HistoryService } from "../services/history-service";
import { Operation, OperationType } from "../types/operation-interface";
import config from "config";
import { HistoryFilters } from "../types/history-filters-interface";


export default class HistoryApi {
    router = Router();
    private historyService: HistoryService;

    constructor(historyService: HistoryService) {
        this.historyService = historyService;
    }

    setRoutes() {
        this.router.get("/", async (req: Request, res: Response) => {

            const defaultPage = config.get<number>("pages.defaultPage");
            const defaultLimit = config.get<number>("pages.defaultLimit");
            const maxLimit = config.get<number>("pages.maxLimit");

            const page = getPositiveInteger(req.query.page, defaultPage);

            const requestedLimit = getPositiveInteger(req.query.limit, defaultLimit);
            const limit = Math.min(requestedLimit, maxLimit);

            const operationType = getStringParam(req.query.operationType);

            const filters: HistoryFilters = {
                pathPrefix: getStringParam(req.query.pathPrefix),
                user: getStringParam(req.query.user),
                documentId: getStringParam(req.query.documentId),
                documentAuthor: getStringParam(req.query.documentAuthor),
                operationType: Object.values(OperationType).includes(operationType as OperationType)
                    ? operationType as OperationType
                    : undefined
            };

            const result: Operation[] =
                await this.historyService.getOperations(filters, page, limit);

            res.status(200).json(result);
        });

        this.router.delete("/", async (req: Request, res: Response) => {

            const result = await this.historyService.clearHistory();

            res.status(200).json({
                message: "History cleared successfully",
                deletedCount: result.deletedCount
            });
        });
    }
}

// Ignore invalid query parameters
const getStringParam = (value: unknown): string | undefined =>
    typeof value === "string" && value.trim().length > 0
        ? value
        : undefined;

const getPositiveInteger = (value: unknown, defaultValue: number): number => {
    if (typeof value !== "string" || !/^\d+$/.test(value)) {
        return defaultValue;
    }

    const number = Number(value);

    return Number.isSafeInteger(number) && number > 0
        ? number
        : defaultValue;
};

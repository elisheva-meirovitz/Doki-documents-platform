import { HistoryService } from "../services/history-service";
import { Request, Response } from "express";
import { OperationType } from "../types/operation-interface";
import { DocumentDetails } from "../types/document-details-interface";

export function historyMiddleware(historyService: HistoryService, operationType: OperationType) {
    return async (req: Request, res: Response) => {
        const details: DocumentDetails = res.locals.documentDetails;

        await historyService.addOperation({
            user: req.userId,
            documentId: details.id,
            documentPath: details.path,
            documentAuthor: details.author,
            operationType
        });

        res.status(res.locals.statusCode ?? 200).json(details);
    };
}
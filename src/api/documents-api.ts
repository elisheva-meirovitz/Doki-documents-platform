import { type Request, type Response, type NextFunction, Router } from "express";
import { DocumentsService } from "../services/documents-service";
import { HistoryService } from "../services/history-service";
import { historyMiddleware } from "../middlewares/history-middleware";
import { validateCreateDocument, validateUpdateDocument } from "../middlewares/validation-middleware";
import { OperationType } from "../types/operation-interface";
import { DocumentFilters } from "../types/document-filters-interface";

// Query parameters are not validated - an invalid value (missing, empty or repeated) is ignored
const getStringParam = (value: unknown): string | undefined =>
    typeof value === "string" && value.trim().length > 0 ? value : undefined;

export default class DocumentApi {
    router = Router();
    private documentsService: DocumentsService;
    private historyService: HistoryService;

    constructor(documentsService: DocumentsService, historyService: HistoryService) {
        this.documentsService = documentsService;
        this.historyService = historyService;
    }

    setRoutes() {
        // Create a document
        this.router.post("/", validateCreateDocument, async (req: Request, res: Response, next: NextFunction) => {
            const { path, title, content } = req.body;

            res.locals.documentDetails = await this.documentsService.createDocument(path, title, content, req.userId);
            res.locals.statusCode = 201;
            next();
        },
            historyMiddleware(this.historyService, OperationType.CREATE)
        );

        //Get all documents
        this.router.get("/", async (req: Request, res: Response) => {
            const filters: DocumentFilters = {
                pathPrefix: getStringParam(req.query.pathPrefix),
                author: getStringParam(req.query.author)
            };
            const sortBy = getStringParam(req.query.sortBy);

            const documents = await this.documentsService.getAllDocuments(filters, sortBy);
            res.status(200).json(documents);
        });

        // Get a document by its ID
        this.router.get("/:id", async (req: Request, res: Response) => {
            const document = await this.documentsService.getDocumentById(req.params.id as string);
            res.status(200).json(document);
        });

        // Update a document
        this.router.put(
            "/:id",
            validateUpdateDocument,
            async (req: Request, res: Response, next: NextFunction) => {
                res.locals.documentDetails = await this.documentsService.updateDocument(
                    req.params.id as string,
                    req.body,
                    req.userId
                );
                next();
            },
            historyMiddleware(this.historyService, OperationType.UPDATE)
        );

        // Delete a document
        this.router.delete(
            "/:id",
            async (req: Request, res: Response, next: NextFunction) => {
                res.locals.documentDetails =
                    await this.documentsService.deleteDocument(req.params.id as string);
                next();
            },
            historyMiddleware(this.historyService, OperationType.DELETE)
        );

        // Download the document as a PDF file
        this.router.get("/:id/pdf", async (req: Request, res: Response, next: NextFunction) => {
            const { title, stream } = await this.documentsService.getDocumentPdf(req.params.id as string);

            stream.on("error", next);
            res.attachment(`${title}.pdf`);
            stream.pipe(res);
        });
    }
}
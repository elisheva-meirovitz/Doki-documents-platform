import "dotenv/config";
import express from "express";
import config from "config";
import { DbConnection } from "./utils/db-conn";
import { DocumentRepository } from "./repository/documents-repository";
import { HistoryRepository } from "./repository/history-repository";
import { DocumentsService } from "./services/documents-service";
import { HistoryService } from "./services/history-service";
import DocumentApi from "./api/documents-api";
import HistoryApi from "./api/history-api";
import { userAuthMiddleware } from "./middlewares/user-auth-middleware";
import { errorMiddleware } from "./middlewares/error-middleware";
import { logger } from "./utils/logger";

export default class App {

    private app = express();
    private dbConnection = new DbConnection();

    async run() {
        try {
            await this.dbConnection.init();

            // Repositories
            const documentRepository = new DocumentRepository(this.dbConnection);
            const historyRepository = new HistoryRepository(this.dbConnection);

            // Services
            const documentsService = new DocumentsService(documentRepository);
            const historyService = new HistoryService(historyRepository);

            // APIs
            const documentsApi = new DocumentApi(documentsService, historyService);
            const historyApi = new HistoryApi(historyService);

            documentsApi.setRoutes();
            historyApi.setRoutes();

            // Middlewares
            this.app.use(userAuthMiddleware);
            this.app.use(express.json());

            // Routes
            this.app.use("/api/documents", documentsApi.router);
            this.app.use("/api/history", historyApi.router);

            // Error Middleware
            this.app.use(errorMiddleware);

            const port = config.get<number>("server.port");

            this.app.listen(port, () => {
                logger.info("Server started", { port });
            });

        } catch (error) {
            logger.error("Failed to start server", { error });
            await this.dbConnection.terminate();
        }
    }
}

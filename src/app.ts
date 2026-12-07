import { DbConnection } from "./utils/db-conn";
import express from "express";
import { errorMiddleware } from "./middlewares/error-middleware";

export default class App {
    private dbConnection?: DbConnection;
    private app = express();

    async run() {
        try {
            // 1. יצירת חיבור ל-DB
            this.dbConnection = new DbConnection();
            await this.dbConnection.init();
            
            // 2. יצירת Repositories
            // 3. יצירת Services
            // 4. יצירת APIs
            // 5. חיבור Middlewares
            // 6. חיבור Routes
            this.app.use(errorMiddleware);
            // 7. הפעלת השרת

        } catch (err) {
            // טיפול בשגיאה
        }
    }
}
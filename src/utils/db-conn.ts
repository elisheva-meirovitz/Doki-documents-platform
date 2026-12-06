import { MongoClient } from "mongodb";
import config from "config";
import { logger } from "./logger";

export class DbConnection {

    private connection: MongoClient | null = null;
    private dbUrl!: string;

    async init() {
        this.dbUrl = config.get<string>("db.url");

        this.connection = new MongoClient(this.dbUrl, { ignoreUndefined: true });
        await this.connection.connect();

        logger.info("Connected to MongoDB", {
            dbName: config.get<string>("db.name")
        });
    }

    getDb() {
        if (!this.connection) {
            throw new Error("DB not connected");
        }
        return this.connection.db(config.get<string>("db.name"))
    }

    async terminate() {
        await this.connection?.close();
        this.connection = null;
        logger.info("MongoDB connection closed");
    }
}
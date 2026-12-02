import { MongoClient } from "mongodb";
import config from "config";

export class DbConnection {

    private connection: MongoClient | null = null;
    private dbUrl!: string;

    async init() {
        this.dbUrl = config.get<string>("db.url");

        this.connection = new MongoClient(this.dbUrl);
        await this.connection.connect();
    }

    getDb() {
        if (!this.connection) {
            throw new Error("DB not connected");
        }
        return this.connection?.db(config.get<string>("db.name"))
    }

    terminate() {
        this.connection?.close();
        this.connection = null;
    }
}
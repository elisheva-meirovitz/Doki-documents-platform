import { DbConnection } from "../utils/db-conn.ts"
import { Operation } from "../types/operation-interface.ts"
import { Collection, Filter } from "mongodb";
import config from "config";
import { HistoryFilters } from "../types/history-filters-interface.ts";
import { logger } from "../utils/logger.ts";
import { escapeRegex } from "../utils/escape.ts";

export class HistoryRepository {

    private collection: Collection<Operation>;

    constructor(dbConnection: DbConnection) {
        this.collection = dbConnection.
            getDb()
            .collection<Operation>(
                config.get<string>("db.collections.history")
            );
    }

    async addRec(operation: Operation) {

        const result = await this.collection.insertOne(operation);

        logger.info("History record added", {
            documentId: operation.documentId,
            documentPath: operation.documentPath,
            operationType: operation.operationType,
            user: operation.user
        });

        return result;
    }

    async getAllRecs(): Promise<Operation[]> {
        const records = await this.collection.find({})
            .sort({ timestamp: -1 })
            .toArray();

        logger.info("History records retrieved", {
            recordsCount: records.length
        });

        return records;
    }

    private buildFilter(filters: HistoryFilters): Filter<Operation> {
        const filter: Filter<Operation> = {};

        if (filters.pathPrefix) {
            filter.documentPath = { $regex: `^${escapeRegex(filters.pathPrefix)}` };
        }

        if (filters.user) {
            filter.user = filters.user;
        }

        if (filters.documentId) {
            filter.documentId = filters.documentId;
        }

        if (filters.documentAuthor) {
            filter.documentAuthor = filters.documentAuthor;
        }

        if (filters.operationType) {
            filter.operationType = filters.operationType;
        }

        return filter;
    }

    async filterBy(filters: HistoryFilters) {
        const filter = this.buildFilter(filters);

        const records = await this.collection.find(filter, { projection: { _id: 0 } })
            .sort({ timestamp: -1 })
            .toArray();

        logger.info("History records filtered", {
            filters,
            recordsCount: records.length
        });

        return records;
    }


    async divideByPages(
        filters: HistoryFilters,
         page: number = config.get<number>("pages.defaultPage"),
        limit: number = config.get<number>("pages.defaultLimit")
    ) {
        const filter = this.buildFilter(filters);

        const records = await this.collection.find(filter, { projection: { _id: 0 } })
            .sort({ timestamp: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray();

        logger.info("History records retrieved by page", {
            page,
            limit,
            recordsCount: records.length
        });

        return records;
    }

    async deleteHistory() {
        const result = await this.collection.deleteMany({});

        logger.warn("History records deleted", {
            deletedCount: result.deletedCount
        });

        return result;
    }
}
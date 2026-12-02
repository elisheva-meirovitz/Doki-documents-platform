import { logger } from "../utils/logger";
import  {DbConnection}  from "../utils/db-conn.ts"
import {Operation} from "../types/operation-interface"
import { Collection, Filter } from "mongodb";
import config from "config";
import { HistoryFilters } from "../types/history-filters-interface";

export class HistoryRepository{

    private collection: Collection<Operation>;

    constructor(dbConnection: DbConnection){
        this.collection = dbConnection.
            getDb()
            .collection<Operation>(
            config.get<string>("db.collections.history")
            );
    }

    addRec(operation : Operation){
        logger.info("History record added", {
            documentId: operation.documentId,
            operationType: operation.operationType,
            user: operation.user
        });
        return this.collection.insertOne(operation);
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

    private buildFilter(filters: HistoryFilters) : Filter<Operation> {
        const filter: Filter<Operation> = {};

        if (filters.pathPrefix) {
            filter.documentPath = { $regex: `^${filters.pathPrefix}` };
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

        const records = await this.collection.find(filter)
            .sort({ timestamp: -1 })
            .toArray();

        logger.info("History records filtered", {
            filters,
            recordsCount: records.length
        });


        return records;
    }


        async divideByPages( filters: HistoryFilters, page: number = 1, limit: number = 6) {
            const filter = this.buildFilter(filters);

            const records = await this.collection.find(filter)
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
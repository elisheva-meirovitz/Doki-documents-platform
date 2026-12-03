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
        return this.collection.insertOne(operation);
    }

    getAllRecs(): Promise<Operation[]> {
        return this.collection.find({})
            .sort({ timestamp: -1 })
            .toArray();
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

        return filter
    }

    filterBy(filters: HistoryFilters) {
        const filter = this.buildFilter(filters);

        return this.collection.find(filter)
            .sort({ timestamp: -1 })
            .toArray();
    }


        divideByPages( filters: HistoryFilters, page: number = 1, limit: number = 6) {
            const filter = this.buildFilter(filters);

            return this.collection.find(filter)
                .sort({ timestamp: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .toArray();
        }

    deleteHistory(){
        return this.collection.deleteMany({});
    }
}
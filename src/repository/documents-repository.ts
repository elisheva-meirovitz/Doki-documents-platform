import { DbConnection } from "../utils/db-conn";
import { logger } from "../utils/logger";
import { Collection, Filter, Sort  } from "mongodb";
import config from "config";
import { Document } from "../types/document-interface";
import { DocumentFilters } from "../types/document-filters-interface";
import { escapeRegex } from "../utils/escape";

export class DocumentRepository {


    private collection: Collection<Document>;

    private readonly allowedSortFields = [
        "title",
        "path",
        "id",
        "author",
        "createdAt",
        "lastUpdatedAt",
        "lastUpdatedBy"
    ];

    constructor(dbConnection: DbConnection) {
        this.collection = dbConnection.
            getDb()
            .collection<Document>(
                config.get<string>("db.collections.documents")
            );
    }

    //create doc
    async createDoc(document: Document) {

        const result = await this.collection.insertOne({ ...document });

        logger.info("Document created", {
            documentId: document.id,
            documentAuthor: document.author,
            documentPath: document.path
        });

        return result;
    }


    // get all docs filtered and sorted
    async getAllFilteredAndSorted(
        filters: DocumentFilters = {},
        sortBy?: string
    ) {
        const filter = this.buildFilter(filters);
        const sort = this.buildSort(sortBy);

        const records = await this.collection
            .find(filter, { projection: { _id: 0 } })
            .sort(sort)
            .toArray();

        logger.info("Documents retrieved", {
            pathPrefix: filters?.pathPrefix,
            author: filters?.author,
            sortBy,
            recordsCount: records.length
        });

        return records;
    }


    // get doc by id
    async getDocById(id: string) {
        const doc  = await this.collection.findOne({ id }, { projection: { _id: 0 } });

        if (!doc) {
            logger.warn("Document not found", {
                documentId: id
            });
        }
        return doc
    }


    // update doc
    async updateDoc(id: string, updates: Partial<Document>) {
        const updated = await this.collection.findOneAndUpdate(
            { id },
            { $set: updates },
            { returnDocument: "after", projection: { _id: 0 } }
        );

        if (!updated) {
            logger.warn("Document not found", {
                documentId: id
            });
            return null;
        }

        logger.info("Document updated", {
            documentId: id,
            documentAuthor: updated.author,
            documentPath: updated.path
        });

        return updated;
    }

    //delete doc
    async deleteDoc(id: string) {
        const result = await this.collection.findOneAndDelete({ id }, { projection: { _id: 0 } });

        if(result){
            logger.info("Document deleted", {
                documentId: id,
                documentAuthor: result.author,
                documentPath: result.path
            });
        }

        else logger.warn("Document not found", {
                documentId: id
            });

        return result;
    }


    private buildFilter(filters: DocumentFilters): Filter<Document> {
        const query: Filter<Document> = {};

        if (filters.pathPrefix) {
            query.path = { $regex: `^${escapeRegex(filters.pathPrefix)}` };
        }

        if (filters.author) {
            query.author = filters.author;
        }

        return query;
    }


    private buildSort(sortBy?: string) : Sort{
        if (!sortBy) {
            return {};
        }

        const isDescending = sortBy.startsWith("-");
        const field = isDescending ? sortBy.substring(1) : sortBy;

        if (!this.allowedSortFields.includes(field)) {
            return {};
        }

        return {
            [field]: isDescending ? -1 : 1
        };
    }

}

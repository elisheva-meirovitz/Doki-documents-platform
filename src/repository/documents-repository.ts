import { DbConnection } from "../utils/db-conn";
import { logger } from "../utils/logger";
import { Collection, Filter, Sort  } from "mongodb";
import config from "config";
import { Document } from "../types/document-interface";
import { DocumentUpdate } from "../types/document-update-interface";
import { DocumentFilters } from "../types/document-filters-interface";

export class DocumentRepository {


    private collection: Collection<Document>;


    constructor(dbConnection: DbConnection) {
        this.collection = dbConnection.
            getDb()
            .collection<Document>(
                config.get<string>("db.collections.documents")
            );
    }

    //create doc
    async createDoc(document: Document) {

        const result = await this.collection.insertOne(document);

        logger.info("Document created", {
            documentId: document.id,
            documentAuthor: document.author,
            documentPath: document.path
        });

        return result;
    }

    private readonly allowedSortFields = [
        "title",
        "path",
        "author",
        "createdAt",
        "lastUpdatedAt"
    ];

    // get all docs filtered and sorted
    async getAllFilteredAndSorted(
        pathPrefix?: string,
        sortBy?: string,
        author?: string
    ) {
        const filters: DocumentFilters = { pathPrefix, author };

        const filter = this.buildFilter(filters);
        const sort = this.buildSort(sortBy);

        const records = await this.collection
            .find(filter)
            .sort(sort)
            .toArray();

        logger.info("Documents retrieved", {
            pathPrefix,
            author,
            sortBy,
            recordsCount: records.length
        });

        return records;
    }


    // get doc by id
    async getDocById(id: string) {
        const doc  = await this.collection.findOne({ id });

        if (!doc) {
            logger.warn("Document not found", {
                documentId: id
            });
        }
        return doc
    }


    // update doc
    async updateDoc(id: string, updates: DocumentUpdate) {
        const result = await this.collection.updateOne(
            { id },
            { $set: updates },
        );

        if(result.matchedCount==0){
            logger.warn("Document not found", {
                documentId: id
            });
            return null;
        }
        
        logger.info("Document update", {
            documentId: id,
            matchedCount: result.matchedCount,
            modifiedCount: result.modifiedCount
        });

        return this.getDocById(id);
    }


    //delete doc
    async deleteDoc(id: string) {
        const result = await this.collection.findOneAndDelete({ id });

        if(result){
            logger.info("Document deleted", {
                documentId: id,
                documentAuthor: result?.author,
                documentPath: result?.path
            });
        } else  logger.warn("Document not found", {
                documentId: id
            });

        return result;
    }


    private buildFilter(filters: DocumentFilters): Filter<Document> {
        const query: Filter<Document> = {};

        if (filters.pathPrefix) {
            query.path = { $regex: `^${filters.pathPrefix}` };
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

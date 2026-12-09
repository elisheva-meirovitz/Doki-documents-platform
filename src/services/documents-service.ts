import { Document } from "../types/document-interface";
import { DocumentDetails } from "../types/document-details-interface";
import { DocumentRepository } from "../repository/documents-repository";
import { DocumentFilters } from "../types/document-filters-interface";
import { DocumentUpdate } from "../types/document-update-interface";
import PDFDocument from "pdfkit";
import config from "config";

export class DocumentsService {

    private documentRepository: DocumentRepository

    constructor(
        documentRepository: DocumentRepository
    ) {
        this.documentRepository = documentRepository
    }

    async createDocument(
        path: string,
        title: string,
        content: string,
        userId: string) {

        const now = new Date();

        const doc: Document = {
            id: crypto.randomUUID(),
            author: userId,
            path: path,
            title: title,
            content: content,
            createdAt: now,
            lastUpdatedAt: now.toISOString(),
            lastUpdatedBy: userId
        }

        await this.documentRepository.createDoc(doc);

        return this.toDetails(doc);
    }

    // get all documents filterd and sorted
    async getAllDocuments(filter?: DocumentFilters, sortBy?: string) {

        const docs: Document[] = await this.documentRepository.getAllFilteredAndSorted(filter, sortBy)

        return docs.map(doc => this.toDetails(doc));
    }

    // get sepicific document by id
    async getDocumentById(id: string) {
        const doc = await this.documentRepository.getDocById(id);

        if (!doc)
            throw this.notFound(id);

        return doc;
    }

    // update ont document
    async updateDocument(id: string, updates: DocumentUpdate, userId: string) {
        const { path, title, content } = updates;

        const updated = await this.documentRepository.updateDoc
            (id,
                {
                    path,
                    title,
                    content,
                    lastUpdatedAt: new Date().toISOString(),
                    lastUpdatedBy: userId
                });

        if (!updated) {
            throw this.notFound(id);
        }

        return this.toDetails(updated);
    }

    // delete a document
    async deleteDocument(id: string) {
        const deleted = await this.documentRepository.deleteDoc(id);

        if (!deleted) {
            throw this.notFound(id);
        }

        return this.toDetails(deleted);
    }

    //convert Document type into DocumentDetails type
    private toDetails(doc: Document): DocumentDetails {
        return {
            id: doc.id,
            author: doc.author,
            path: doc.path,
            title: doc.title
        }
    }

    private notFound(id: string) {
        return Object.assign(new Error(`Document ${id} not found`), { status: 404 });
    }

    async getDocumentPdf(id: string) {
        const doc = await this.getDocumentById(id);

        const pdf = new PDFDocument();
        pdf.fontSize(config.get<number>("pdf.titleFontSize")).text(doc.title, { align: "center" });
        pdf.moveDown();
        pdf.fontSize(config.get<number>("pdf.contentFontSize")).text(doc.content);
        pdf.end();

        return { title: doc.title, stream: pdf };
    }

}



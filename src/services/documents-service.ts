import { Document } from "../types/document-interface";
import { DocumentDetails } from "../types/document-details-interface";
import { DocumentRepository } from "../repository/documents-repository";

export class DocumentsService {

    private documentRepository: DocumentRepository

    constructor(
        documentRepository: DocumentRepository
    ) {
        this.documentRepository = documentRepository
    }

    public async createDocument(
        path: string,
        title: string,
        content: string,
        userId: string) {

        const doc: Document = {
            id : crypto.randomUUID(),
            author : userId,
            path : path,
            title : title,
            content : content,
            createdAt : new Date(),
            lastUpdatedAt : new Date().toISOString(),
            lastUpdatedBy : userId
        }
        
        await this.documentRepository.createDoc(doc);

        const details: DocumentDetails = {
            id: doc.id,
            author: doc.author,
            path: doc.path,
            title: doc.title
        };

        return details;
    }

    // getAllDocuments	לקבל מסמכים ולהחזיר רק DocumentDetails
    getAllDocuments(){

    }

    // getDocumentById	לשלוף מסמך לפי מזהה

    getDocumentById(){

    }

    // updateDocument	להוסיף lastUpdatedAt ו־lastUpdatedBy ולבצע עדכון
    updateDocument(){
        
    }

    // deleteDocument	למחוק מסמך ולהחזיר את פרטיו
    deleteDocument(){

    }

}



export interface DocumentSummary {
  id: string;
  path: string;
  title: string;
  author: string;
}

export interface DocumentRecord extends DocumentSummary {
  content: string;
  createdAt: string;
  lastUpdatedAt: string;
  lastUpdatedBy: string;
}

export interface CreateDocumentInput {
  path: string;
  title: string;
  content: string;
}

export type OperationType = "CREATE" | "UPDATE" | "DELETE";

export interface HistoryEntry {
  user: string;
  documentId: string;
  documentPath: string;
  documentAuthor: string;
  operationType: OperationType;
  timestamp: string;
}

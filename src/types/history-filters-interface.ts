import {OperationType} from "./operation-interface"

export interface HistoryFilters {
    pathPrefix?: string;
    user?: string;
    documentId?: string;
    documentAuthor?: string;
    operationType?: OperationType;
}

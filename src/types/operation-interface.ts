export interface Operation{
    user : string;
    documentId : string 
    documentPath : string 
    documentAuthor : string 
    timestamp :Date 
    operationType : OperationType; 
}

export enum OperationType {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE'
}
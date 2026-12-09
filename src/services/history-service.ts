import { Operation } from "../types/operation-interface.ts";
import { HistoryRepository } from "../repository/history-repository.ts";
import { HistoryFilters } from "../types/history-filters-interface.ts";

export class HistoryService {

    private historyRepository: HistoryRepository;

    constructor(historyRepository: HistoryRepository) {
        this.historyRepository = historyRepository;
    }

    addOperation(operation: Omit<Operation, "timestamp">) {
        const timestamp = new Date();
        return this.historyRepository.addRec({ ...operation, timestamp});
    }

    getOperations(filters: HistoryFilters, page: number, limit: number) {
        return this.historyRepository.divideByPages(filters, page, limit);
    }

    clearHistory() {
        return this.historyRepository.deleteHistory();
    }
}
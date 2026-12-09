import type {
  CreateDocumentInput,
  DocumentSummary,
  DocumentRecord,
  HistoryEntry,
  OperationType,
} from "./types";

const API_BASE = "/api";
const API_REQUEST_TIMEOUT_MS = 12_000;

async function request<T>(
  path: string,
  userId: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("X-User-Id", userId.trim());

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetchApi(`${API_BASE}${path}`, { ...init, headers });
  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload as T;
}

async function fetchApi(input: string, init: RequestInit) {
  const method = init.method?.toUpperCase() ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    return fetch(input, init);
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(
    () => controller.abort(),
    API_REQUEST_TIMEOUT_MS,
  );

  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        "The server did not respond in time. Check that MongoDB is reachable.",
      );
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

function queryString(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function getDocuments(
  userId: string,
  filters: { pathPrefix?: string; author?: string; sortBy?: string } = {},
) {
  return request<DocumentSummary[]>(
    `/documents${queryString(filters)}`,
    userId,
  );
}

export function getDocument(userId: string, id: string) {
  return request<DocumentRecord>(
    `/documents/${encodeURIComponent(id)}`,
    userId,
  );
}

export function createDocument(userId: string, input: CreateDocumentInput) {
  return request<DocumentSummary>("/documents", userId, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateDocument(
  userId: string,
  id: string,
  input: CreateDocumentInput,
) {
  return request<DocumentSummary>(`/documents/${encodeURIComponent(id)}`, userId, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function deleteDocument(userId: string, id: string) {
  return request<void>(`/documents/${encodeURIComponent(id)}`, userId, {
    method: "DELETE",
  });
}

export function getHistory(
  userId: string,
  filters: {
    page: number;
    limit: number;
    operation?: OperationType | "";
    path?: string;
    user?: string;
    documentId?: string;
    documentAuthor?: string;
  },
) {
  const { operation, path, ...pagination } = filters;
  return request<HistoryEntry[]>(
    `/history${queryString({
      ...pagination,
      operationType: operation || undefined,
      pathPrefix: path,
    })}`,
    userId,
  );
}

export function clearHistory(userId: string) {
  return request<void>("/history", userId, { method: "DELETE" });
}

export async function downloadDocumentPdf(userId: string, id: string, title: string) {
  const response = await fetchApi(
    `${API_BASE}/documents/${encodeURIComponent(id)}/pdf`,
    { headers: { "X-User-Id": userId.trim() } },
  );

  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `PDF download failed (${response.status})`;
    throw new Error(message);
  }

  const objectUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  const filename = title.replace(/[<>:"/\\|?*]/g, "-").trim();
  link.href = objectUrl;
  link.download = `${filename || "document"}.pdf`;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

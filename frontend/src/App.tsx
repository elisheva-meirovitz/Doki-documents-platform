import {
  Activity,
  ArrowDownWideNarrow,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  File,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  History,
  LayoutGrid,
  Layers3,
  List,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  clearHistory,
  createDocument,
  deleteDocument,
  downloadDocumentPdf,
  getDocument,
  getDocuments,
  getHistory,
  updateDocument,
} from "./api";
import type {
  CreateDocumentInput,
  DocumentRecord,
  DocumentSummary,
  HistoryEntry,
  OperationType,
} from "./types";
import "./App.css";

type View = "documents" | "history";
type Notice = { kind: "success" | "error"; message: string } | null;
type EditorState = "create" | "edit" | null;
type ConfirmAction = "delete-document" | "clear-history" | null;
type FileView = "grid" | "list";

const USER_STORAGE_KEY = "doki-user-id";
const HISTORY_PAGE_SIZE = 10;
const sortOptions = [
  { value: "-lastUpdatedAt", label: "Recently updated" },
  { value: "title", label: "Name: A–Z" },
  { value: "-title", label: "Name: Z–A" },
  { value: "createdAt", label: "Oldest created" },
  { value: "-createdAt", label: "Recently created" },
] as const;
const actionOptions = [
  { value: "", label: "All actions" },
  { value: "CREATE", label: "Created" },
  { value: "UPDATE", label: "Updated" },
  { value: "DELETE", label: "Deleted" },
] as const;

const emptyDocument: CreateDocumentInput = {
  path: "",
  title: "",
  content: "",
};

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something unexpected happened";
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function documentIcon(title: string, size = 20) {
  const extension = title.split(".").pop()?.toLowerCase();
  if (["xls", "xlsx", "csv"].includes(extension ?? "")) {
    return <FileSpreadsheet size={size} strokeWidth={1.8} />;
  }
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(extension ?? "")) {
    return <FileImage size={size} strokeWidth={1.8} />;
  }
  if (["ts", "tsx", "js", "jsx", "json", "html", "css"].includes(extension ?? "")) {
    return <FileCode2 size={size} strokeWidth={1.8} />;
  }
  return extension === title.toLowerCase() ? <File size={size} strokeWidth={1.8} /> : <FileText size={size} strokeWidth={1.8} />;
}

function documentKind(title: string) {
  const extension = title.split(".").pop()?.toLowerCase();
  if (["xls", "xlsx", "csv"].includes(extension ?? "")) return "sheet";
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(extension ?? "")) return "image";
  if (["ts", "tsx", "js", "jsx", "json", "html", "css"].includes(extension ?? "")) return "code";
  return "text";
}

function folderSegments(path: string) {
  const normalizedPath = path.replace(/\\/g, "/").replace(/^[A-Za-z]:\//, "");
  return normalizedPath.split("/").filter(Boolean);
}

function operationLabel(operation: OperationType) {
  const labels: Record<OperationType, string> = {
    CREATE: "Document created",
    UPDATE: "Document updated",
    DELETE: "Document deleted",
  };
  return labels[operation];
}

interface DropdownOption<Value extends string> {
  value: Value;
  label: string;
}

interface StyledDropdownProps<Value extends string> {
  value: Value;
  label: string;
  id: string;
  icon: ReactNode;
  options: readonly DropdownOption<Value>[];
  className?: string;
  onChange: (value: Value) => void;
}

function StyledDropdown<Value extends string>({
  value,
  label,
  id,
  icon,
  options,
  className = "",
  onChange,
}: StyledDropdownProps<Value>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );
  const selectedOption = options[selectedIndex];

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const focusOption = (index: number) => {
    optionRefs.current[index]?.focus();
  };

  const openAt = (index: number) => {
    setIsOpen(true);
    window.requestAnimationFrame(() => focusOption(index));
  };

  const handleOptionKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const direction = event.key === "ArrowDown" ? 1 : -1;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      focusOption((index + direction + options.length) % options.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOption(options.length - 1);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`select-filter custom-dropdown ${className}${isOpen ? " open" : ""}`}
      onBlur={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsOpen(false);
        }
      }}
    >
      {icon}
      <button
        ref={triggerRef}
        className="dropdown-trigger"
        type="button"
        aria-label={`${label}, currently ${selectedOption.label}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen((open) => !open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const direction = event.key === "ArrowDown" ? 1 : -1;
            openAt(
              (selectedIndex + direction + options.length) % options.length,
            );
          }
        }}
      >
        <span>{selectedOption.label}</span>
      </button>
      <ChevronDown className="dropdown-chevron" size={14} aria-hidden="true" />
      <div
        className="dropdown-options"
        id={id}
        role="menu"
        aria-label={label}
        hidden={!isOpen}
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(element) => {
              optionRefs.current[index] = element;
            }}
            type="button"
            role="menuitemradio"
            aria-checked={option.value === value}
            className={`dropdown-option${option.value === value ? " selected" : ""}`}
            onClick={() => {
              onChange(option.value);
              setIsOpen(false);
              triggerRef.current?.focus();
            }}
            onKeyDown={(event) => handleOptionKeyDown(event, index)}
          >
            <span>{option.label}</span>
            {option.value === value && <Check size={16} aria-hidden="true" />}
          </button>
        ))}
      </div>
    </div>
  );
}

function App() {
  const [view, setView] = useState<View>("documents");
  const [userId, setUserId] = useState(
    () => window.localStorage.getItem(USER_STORAGE_KEY) || "demo-user",
  );
  const [userIdDraft, setUserIdDraft] = useState(userId);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDocument, setSelectedDocument] =
    useState<DocumentRecord | null>(null);
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [documentsError, setDocumentsError] = useState("");
  const [search, setSearch] = useState("");
  const [documentAuthor, setDocumentAuthor] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("");
  const [fileView, setFileView] = useState<FileView>("grid");
  const [sortBy, setSortBy] = useState("-lastUpdatedAt");
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [editor, setEditor] = useState<EditorState>(null);
  const [form, setForm] = useState<CreateDocumentInput>(emptyDocument);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyReload, setHistoryReload] = useState(0);
  const [historyOperation, setHistoryOperation] = useState<OperationType | "">("");
  const [historyPathDraft, setHistoryPathDraft] = useState("");
  const [historyPath, setHistoryPath] = useState("");
  const [historyUser, setHistoryUser] = useState("");
  const [historyDocumentId, setHistoryDocumentId] = useState("");
  const [historyDocumentAuthor, setHistoryDocumentAuthor] = useState("");

  useEffect(() => {
    window.localStorage.setItem(USER_STORAGE_KEY, userId);
  }, [userId]);

  const loadDocuments = useCallback(async () => {
    try {
      const result = await getDocuments(userId, {
        pathPrefix: selectedFolder || undefined,
        author: documentAuthor.trim() || undefined,
        sortBy,
      });
      setDocuments(result);
      setDocumentsError("");
    } catch (error) {
      setDocumentsError(errorMessage(error));
      setDocuments([]);
    } finally {
      setLoadingDocuments(false);
    }
  }, [documentAuthor, selectedFolder, sortBy, userId]);

  useEffect(() => {
    let active = true;
    getDocuments(userId, {
      pathPrefix: selectedFolder || undefined,
      author: documentAuthor.trim() || undefined,
      sortBy,
    })
      .then((result) => {
        if (!active) return;
        setDocuments(result);
        setDocumentsError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setDocumentsError(errorMessage(error));
        setDocuments([]);
      })
      .finally(() => {
        if (active) setLoadingDocuments(false);
      });

    return () => {
      active = false;
    };
  }, [documentAuthor, selectedFolder, sortBy, userId]);

  useEffect(() => {
    if (!selectedId) return;

    let active = true;
    getDocument(userId, selectedId)
      .then((document) => {
        if (active) setSelectedDocument(document);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setSelectedDocument(null);
        setNotice({ kind: "error", message: errorMessage(error) });
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [detailRefresh, selectedId, userId]);

  useEffect(() => {
    if (view !== "history") return;
    let active = true;
    getHistory(userId, {
      page: historyPage,
      limit: HISTORY_PAGE_SIZE,
      operation: historyOperation,
      path: historyPath,
      user: historyUser,
      documentId: historyDocumentId.trim() || undefined,
      documentAuthor: historyDocumentAuthor.trim() || undefined,
    })
      .then((result) => {
        if (!active) return;
        setHistoryEntries(result);
        setHistoryError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setHistoryError(errorMessage(error));
        setHistoryEntries([]);
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [
    historyOperation,
    historyPage,
    historyPath,
    historyReload,
    historyUser,
    historyDocumentId,
    historyDocumentAuthor,
    userId,
    view,
  ]);

  const folderEntries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const document of documents) {
      const segments = folderSegments(document.path);
      for (let index = 1; index <= segments.length; index += 1) {
        const path = segments.slice(0, index).join("/");
        counts.set(path, (counts.get(path) ?? 0) + 1);
      }
    }

    return Array.from(counts, ([path, count]) => {
      const segments = path.split("/");
      return {
        path,
        name: segments.at(-1) ?? path,
        parentPath: segments.slice(0, -1).join("/"),
        depth: segments.length - 1,
        count,
      };
    }).sort((left, right) =>
      left.path.localeCompare(right.path, undefined, { sensitivity: "base" }),
    );
  }, [documents]);

  const childFolders = folderEntries.filter(
    (folder) => folder.parentPath === selectedFolder,
  );
  const visibleDocuments = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("en");
    return documents.filter((document) => {
      const inCurrentFolder = folderSegments(document.path).join("/") === selectedFolder;
      if (!inCurrentFolder && !term) return false;
      return (
        !term ||
        `${document.title} ${document.path} ${document.author}`
          .toLocaleLowerCase("en")
          .includes(term)
      );
    });
  }, [documents, search, selectedFolder]);
  const searchTerm = search.trim().toLocaleLowerCase("en");
  const visibleFolders = searchTerm
    ? folderEntries.filter((folder) => folder.name.toLocaleLowerCase("en").includes(searchTerm))
    : childFolders;
  const currentFolderSegments = selectedFolder.split("/").filter(Boolean);
  const currentFolderName = currentFolderSegments.at(-1) ?? "All files";

  const applyUserId = () => {
    const nextUserId = userIdDraft.trim();
    if (!nextUserId) {
      setNotice({ kind: "error", message: "User ID cannot be empty" });
      return;
    }
    if (nextUserId === userId) {
      setUserIdDraft(userId);
      return;
    }
    setUserIdDraft(nextUserId);
    setLoadingDocuments(true);
    setDocumentsError("");
    if (selectedId) {
      setSelectedDocument(null);
      setLoadingDetail(true);
    }
    if (view === "history") {
      setLoadingHistory(true);
      setHistoryError("");
    }
    setUserId(nextUserId);
  };

  const selectDocument = (id: string | null) => {
    if (id === selectedId) return;
    setSelectedId(id);
    setSelectedDocument(null);
    setLoadingDetail(Boolean(id));
  };

  const refreshDocuments = () => {
    setLoadingDocuments(true);
    setDocumentsError("");
    void loadDocuments();
  };

  const browseFolder = (path: string) => {
    setLoadingDocuments(true);
    setDocumentsError("");
    setSelectedFolder(path);
    setSearch("");
    setSelectedId(null);
    setSelectedDocument(null);
    setLoadingDetail(false);
  };

  const refreshHistory = () => {
    setLoadingHistory(true);
    setHistoryError("");
    setHistoryReload((current) => current + 1);
  };

  const openHistory = () => {
    if (view === "history") {
      refreshHistory();
      return;
    }
    setView("history");
    setLoadingHistory(true);
    setHistoryError("");
  };

  const changeHistoryPage = (page: number) => {
    setLoadingHistory(true);
    setHistoryPage(page);
  };

  const openCreateEditor = () => {
    setForm(emptyDocument);
    setEditor("create");
  };

  const openEditEditor = () => {
    if (!selectedDocument) return;
    setForm({
      path: selectedDocument.path,
      title: selectedDocument.title,
      content: selectedDocument.content,
    });
    setEditor("edit");
  };

  const submitDocument = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result =
        editor === "edit" && selectedId
          ? await updateDocument(userId, selectedId, form)
          : await createDocument(userId, form);
      setEditor(null);
      setView("documents");
      setSelectedId(result.id);
      setSelectedDocument(null);
      setLoadingDetail(true);
      setDetailRefresh((current) => current + 1);
      setLoadingDocuments(true);
      setDocumentsError("");
      await loadDocuments();
      setNotice({
        kind: "success",
        message: editor === "edit" ? "Document updated successfully" : "Document created successfully",
      });
    } catch (error) {
      setNotice({ kind: "error", message: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const removeSelectedDocument = async () => {
    if (!selectedId || !selectedDocument) return;
    setDeleting(true);
    try {
      await deleteDocument(userId, selectedId);
      setConfirmAction(null);
      selectDocument(null);
      setLoadingDocuments(true);
      setDocumentsError("");
      await loadDocuments();
      setNotice({ kind: "success", message: "Document deleted" });
    } catch (error) {
      setConfirmAction(null);
      setNotice({ kind: "error", message: errorMessage(error) });
    } finally {
      setDeleting(false);
    }
  };

  const downloadSelectedDocument = async () => {
    if (!selectedId || !selectedDocument) return;
    try {
      await downloadDocumentPdf(userId, selectedId, selectedDocument.title);
      setNotice({ kind: "success", message: "PDF download started" });
    } catch (error) {
      setNotice({ kind: "error", message: errorMessage(error) });
    }
  };

  const clearAllHistory = async () => {
    setClearingHistory(true);
    try {
      await clearHistory(userId);
      setConfirmAction(null);
      setLoadingHistory(true);
      setHistoryPage(1);
      setHistoryReload((current) => current + 1);
      setNotice({ kind: "success", message: "Activity history cleared" });
    } catch (error) {
      setConfirmAction(null);
      setNotice({ kind: "error", message: errorMessage(error) });
    } finally {
      setClearingHistory(false);
    }
  };

  const applyHistoryPath = () => {
    const nextPath = historyPathDraft.trim();
    if (nextPath === historyPath && historyPage === 1) {
      refreshHistory();
      return;
    }
    setLoadingHistory(true);
    setHistoryError("");
    setHistoryPage(1);
    setHistoryPath(nextPath);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark" aria-hidden="true">
            <Layers3 size={21} strokeWidth={2.2} />
          </span>
          <span className="brand-copy">
            <strong>doki</strong>
            <small>Your document workspace</small>
          </span>
        </a>

        <nav className="main-nav" aria-label="Main navigation">
          <button
            className={view === "documents" ? "nav-item active" : "nav-item"}
            onClick={() => setView("documents")}
            aria-label="All documents"
          >
            <FolderOpen size={18} />
            <span>All documents</span>
            <span className="nav-count">{documents.length}</span>
          </button>
          <button
            className={view === "history" ? "nav-item active" : "nav-item"}
            onClick={openHistory}
            aria-label="Activity history"
          >
            <History size={18} />
            <span>Activity history</span>
          </button>
        </nav>

        <button
          className="nav-item muted-nav"
          onClick={openCreateEditor}
          aria-label="New document"
        >
          <Plus size={18} />
          <span>New document</span>
        </button>

        <div className="sidebar-user">
          <span className="user-avatar"><UserRound size={17} /></span>
          <span className="user-label">
            <strong>{userId}</strong>
            <small>ACTIVE USER</small>
          </span>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{view === "documents" ? "Documents" : "Activity history"}</strong>
          </div>
          <div className="topbar-actions">
            <div className="user-id-control">
              <UserRound size={16} />
              <input
                aria-label="User ID for API requests"
                value={userIdDraft}
                onChange={(event) => setUserIdDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") applyUserId();
                }}
              />
              {userIdDraft.trim() !== userId && (
                <button className="apply-user" onClick={applyUserId} title="Apply user ID">
                  <Check size={15} />
                </button>
              )}
            </div>
            <span className="secure-indicator" title="Requests are identified with X-User-Id">
              <ShieldCheck size={18} />
            </span>
          </div>
        </header>

        <div className="page-content">
          {view === "documents" ? (
            <>
              <section className="welcome-banner">
                <div className="welcome-copy">
                  <div className="eyebrow"><Sparkles size={14} /> YOUR WORKSPACE</div>
                  <h1>Your archive.<br />At your pace.</h1>
                  <p>Your working archive. Clear, searchable, and always within reach.</p>
                </div>
              </section>

              <section className="documents-section">
                <div className="section-heading">
                  <div>
                    <h2>{currentFolderName}</h2>
                    <p>
                      {loadingDocuments
                        ? "Loading your files…"
                        : `${documents.length} files · ${folderEntries.length} folders`}
                    </p>
                  </div>
                </div>

                <div className="filter-toolbar">
                  <label className="filter-input file-search">
                    <Search size={16} />
                    <input
                      value={search}
                      placeholder={selectedFolder ? "Search this folder" : "Search files and folders"}
                      onChange={(event) => setSearch(event.target.value)}
                      aria-label="Search files and folders"
                    />
                  </label>
                  <label className="filter-input author-filter">
                    <UserRound size={15} />
                    <input
                      value={documentAuthor}
                      placeholder="Filter by author"
                      onChange={(event) => {
                        setLoadingDocuments(true);
                        setDocumentsError("");
                        setDocumentAuthor(event.target.value);
                      }}
                      aria-label="Filter documents by author"
                    />
                  </label>
                  <StyledDropdown
                    label="Sort documents"
                    id="sort-options"
                    icon={<ArrowDownWideNarrow size={15} aria-hidden="true" />}
                    options={sortOptions}
                    className="sort-filter"
                    value={sortBy}
                    onChange={(nextSortBy) => {
                      setLoadingDocuments(true);
                      setDocumentsError("");
                      setSortBy(nextSortBy);
                    }}
                  />
                  <div className="view-toggle" role="group" aria-label="File view">
                    <button
                      className={fileView === "grid" ? "active" : ""}
                      onClick={() => setFileView("grid")}
                      aria-label="Grid view"
                      aria-pressed={fileView === "grid"}
                      title="Grid view"
                    >
                      <LayoutGrid size={17} />
                    </button>
                    <button
                      className={fileView === "list" ? "active" : ""}
                      onClick={() => setFileView("list")}
                      aria-label="List view"
                      aria-pressed={fileView === "list"}
                      title="List view"
                    >
                      <List size={17} />
                    </button>
                  </div>
                  <button
                    className="icon-button refresh-button"
                    onClick={refreshDocuments}
                    disabled={loadingDocuments}
                    aria-label="Refresh document list"
                    title="Refresh"
                  >
                    <RefreshCw size={16} className={loadingDocuments ? "spin" : ""} />
                  </button>
                </div>

                {documentsError && (
                  <div className="inline-error" role="alert">
                    <span>{documentsError}</span>
                    <button onClick={() => void loadDocuments()}>Try again</button>
                  </div>
                )}

                <div className={`library-layout${selectedId ? " has-selection" : ""}`}>
                  <aside className="folder-tree" aria-label="Folder navigation">
                    <div className="folder-tree-heading">
                      <h3>Folders</h3>
                      <span>{folderEntries.length}</span>
                    </div>
                    <button
                      className={`folder-tree-item root-folder${selectedFolder === "" ? " active" : ""}`}
                      onClick={() => browseFolder("")}
                      aria-current={selectedFolder === "" ? "page" : undefined}
                    >
                      <FolderOpen size={17} />
                      <span>All files</span>
                      <small>{documents.length}</small>
                    </button>
                    {folderEntries.map((folder) => (
                      <button
                        key={folder.path}
                        className={`folder-tree-item${selectedFolder === folder.path ? " active" : ""}`}
                        style={{ paddingLeft: `${12 + folder.depth * 15}px` }}
                        onClick={() => browseFolder(folder.path)}
                        aria-current={selectedFolder === folder.path ? "page" : undefined}
                        title={folder.path}
                      >
                        <Folder size={16} />
                        <span>{folder.name}</span>
                        <small>{folder.count}</small>
                      </button>
                    ))}
                  </aside>

                  <div className="documents-area">
                    <nav className="file-breadcrumbs" aria-label="Current folder">
                      <button onClick={() => browseFolder("")}>All files</button>
                      {currentFolderSegments.map((segment, index) => {
                        const folderPath = currentFolderSegments
                          .slice(0, index + 1)
                          .join("/");
                        return (
                          <span className="breadcrumb-segment" key={folderPath}>
                            <ChevronRight size={14} />
                            <button onClick={() => browseFolder(folderPath)}>
                              {segment}
                            </button>
                          </span>
                        );
                      })}
                    </nav>

                    {loadingDocuments ? (
                      <div className={`document-grid ${fileView}`}>
                        {Array.from({ length: 6 }, (_, index) => (
                          <div className="document-skeleton" key={index}>
                            <span /><i /><i /><i />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <>
                        {visibleFolders.length > 0 && (
                          <section className="folder-section">
                            <div className="browser-section-heading">
                              <h3>Folders</h3>
                              <span>{visibleFolders.length}</span>
                            </div>
                            <div className={`folder-grid ${fileView}`}>
                              {visibleFolders.map((folder) => (
                                <button
                                  className="folder-card"
                                  key={folder.path}
                                  onClick={() => browseFolder(folder.path)}
                                  title={`Open ${folder.path}`}
                                >
                                  <span className="folder-card-icon">
                                    <Folder size={22} />
                                  </span>
                                  <span className="folder-card-copy">
                                    <strong>{folder.name}</strong>
                                    <small>{folder.count} {folder.count === 1 ? "item" : "items"}</small>
                                  </span>
                                  <ChevronRight size={16} />
                                </button>
                              ))}
                            </div>
                          </section>
                        )}

                        {visibleDocuments.length > 0 && (
                          <section className="file-section">
                            <div className="browser-section-heading">
                              <h3>Files</h3>
                              <span>{visibleDocuments.length}</span>
                            </div>
                            <div className={`document-grid ${fileView}`}>
                              {visibleDocuments.map((document) => (
                                <button
                                  key={document.id}
                                  className={`document-card${selectedId === document.id ? " selected" : ""}`}
                                  onClick={() => selectDocument(document.id)}
                                >
                                  <span className={`file-icon file-kind-${documentKind(document.title)}`}>
                                    {documentIcon(document.title)}
                                  </span>
                                  <strong className="document-title">{document.title}</strong>
                                  <span className="document-path">
                                    <FolderOpen size={13} /> {document.path || "No folder"}
                                  </span>
                                  <span className="card-footer">
                                    <span className="author-avatar">{document.author.slice(0, 1).toUpperCase()}</span>
                                    <span>{document.author}</span>
                                  </span>
                                </button>
                              ))}
                            </div>
                          </section>
                        )}

                        {visibleFolders.length === 0 && visibleDocuments.length === 0 && (
                          <div className="empty-state">
                            <div className="empty-icon"><FileText size={24} /></div>
                            <h3>{documentsError
                              ? "We couldn't load your files"
                              : search
                                ? "No matching files or folders"
                                : selectedFolder
                                  ? "This folder is empty"
                                  : "Your workspace is empty"}</h3>
                            <p>{documentsError
                              ? "Check the backend and MongoDB connection, then try again."
                              : search
                                ? "Try another search or choose a different folder."
                                : "New documents will appear here as you add them."}</p>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {selectedId && (
                    <aside className="detail-panel" aria-label="Document details">
                      {loadingDetail ? (
                        <div className="detail-loading"><LoaderCircle className="spin" size={22} /> Loading details...</div>
                      ) : selectedDocument ? (
                        <>
                          <div className="detail-header">
                            <div>
                              <span className="detail-kicker">PREVIEW</span>
                              <h3>Document details</h3>
                            </div>
                            <button
                              className="icon-button"
                              onClick={() => selectDocument(null)}
                              aria-label="Close document details"
                            >
                              <X size={17} />
                            </button>
                          </div>
                          <div className={`detail-file-icon file-kind-${documentKind(selectedDocument.title)}`}>
                            {documentIcon(selectedDocument.title, 24)}
                          </div>
                          <h4 className="detail-title">{selectedDocument.title}</h4>
                          <p className="detail-path"><FolderOpen size={14} /> {selectedDocument.path || "No folder"}</p>
                          <div className="detail-actions">
                            <button onClick={openEditEditor}><Pencil size={15} /> Edit</button>
                            <button onClick={() => void downloadSelectedDocument()}><Download size={15} /> PDF</button>
                            <button
                              className="delete-action"
                              onClick={() => setConfirmAction("delete-document")}
                              disabled={deleting}
                              aria-label="Delete document"
                            >
                              {deleting ? <LoaderCircle className="spin" size={15} /> : <Trash2 size={15} />}
                            </button>
                          </div>
                          <div className="detail-separator" />
                          <div className="detail-meta">
                            <div><span>Created by</span><strong><UserRound size={14} /> {selectedDocument.author}</strong></div>
                            <div><span>Created on</span><strong><CalendarDays size={14} /> {formatDate(selectedDocument.createdAt)}</strong></div>
                            <div><span>Last updated</span><strong><Clock3 size={14} /> {formatDate(selectedDocument.lastUpdatedAt)}</strong></div>
                          </div>
                          <div className="content-preview">
                            <div className="preview-heading">
                              <span>Document content</span>
                              <span className="preview-lock"><ShieldCheck size={13} /> Private</span>
                            </div>
                            <p>{selectedDocument.content || "No content to display."}</p>
                          </div>
                        </>
                      ) : (
                        <div className="detail-loading">Unable to display this document.</div>
                      )}
                    </aside>
                  )}
                </div>
              </section>
            </>
          ) : (
            <section className="history-section">
              <div className="section-heading history-heading">
                <div>
                  <h2>Activity history</h2>
                  <p>Every action and document change, recorded in one place.</p>
                </div>
                <button className="outline-button" onClick={() => setConfirmAction("clear-history")}>
                  <Trash2 size={16} />
                  Clear history
                </button>
              </div>

              <div className="history-filters">
                <label className="filter-input history-path">
                  <Search size={16} />
                  <input
                    value={historyPathDraft}
                    placeholder="Search by document path"
                    onChange={(event) => setHistoryPathDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") applyHistoryPath();
                    }}
                  />
                  <button className="filter-apply" onClick={applyHistoryPath}>Search</button>
                </label>
                <StyledDropdown
                  label="Filter by action type"
                  id="action-type-options"
                  icon={<Activity size={15} aria-hidden="true" />}
                  options={actionOptions}
                  className="action-filter"
                  value={historyOperation}
                  onChange={(operation) => {
                    setLoadingHistory(true);
                    setHistoryError("");
                    setHistoryPage(1);
                    setHistoryOperation(operation);
                  }}
                />
                <label className="filter-input history-user">
                  <UserRound size={16} />
                  <input
                    value={historyUser}
                    placeholder="Action user"
                    aria-label="Filter by action user"
                    onChange={(event) => {
                      setLoadingHistory(true);
                      setHistoryError("");
                      setHistoryPage(1);
                      setHistoryUser(event.target.value);
                    }}
                  />
                </label>
                <label className="filter-input history-document-id">
                  <FileText size={15} />
                  <input
                    value={historyDocumentId}
                    placeholder="Document ID"
                    aria-label="Filter by document ID"
                    onChange={(event) => {
                      setLoadingHistory(true);
                      setHistoryError("");
                      setHistoryPage(1);
                      setHistoryDocumentId(event.target.value);
                    }}
                  />
                </label>
                <label className="filter-input history-document-author">
                  <UserRound size={15} />
                  <input
                    value={historyDocumentAuthor}
                    placeholder="Document author"
                    aria-label="Filter by document author"
                    onChange={(event) => {
                      setLoadingHistory(true);
                      setHistoryError("");
                      setHistoryPage(1);
                      setHistoryDocumentAuthor(event.target.value);
                    }}
                  />
                </label>
              </div>

              {historyError && (
                <div className="inline-error" role="alert">
                  <span>{historyError}</span>
                  <button onClick={refreshHistory}>Try again</button>
                </div>
              )}

              <div className="history-card">
                <div className="history-card-heading">
                  <div><h3>Recent activity</h3><span>Page {historyPage}</span></div>
                  <button
                    className="icon-button"
                    onClick={refreshHistory}
                    disabled={loadingHistory}
                    aria-label="Refresh history"
                  >
                    <RefreshCw size={16} className={loadingHistory ? "spin" : ""} />
                  </button>
                </div>
                {loadingHistory ? (
                  <div className="history-loading"><LoaderCircle className="spin" size={22} /> Loading activity...</div>
                ) : historyEntries.length ? (
                  <div className="history-list">
                    {historyEntries.map((entry, index) => (
                      <article className="history-entry" key={`${entry.documentId}-${entry.timestamp}-${index}`}>
                        <span className={`history-operation-icon ${entry.operationType.toLowerCase()}`}>
                          {entry.operationType === "CREATE" ? <Plus size={16} />
                            : entry.operationType === "UPDATE" ? <Pencil size={15} />
                              : <Trash2 size={15} />}
                        </span>
                        <div className="history-entry-main">
                          <strong>{operationLabel(entry.operationType)}</strong>
                          <span>{entry.documentPath || entry.documentId}</span>
                        </div>
                        <div className="history-entry-user">
                          <span className="mini-avatar">{entry.user.slice(0, 1).toUpperCase()}</span>
                          <span>{entry.user}</span>
                        </div>
                        <time dateTime={entry.timestamp}>{formatDate(entry.timestamp)}</time>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="history-empty">
                    <div className="empty-icon"><History size={23} /></div>
                    <strong>{historyError ? "Unable to load activity history" : "No activity to show"}</strong>
                    <span>{historyError ? "Make sure the server is running, then try again." : "Document actions will appear here."}</span>
                  </div>
                )}
                <div className="pagination">
                  <span>Up to {HISTORY_PAGE_SIZE} actions per page</span>
                  <div>
                    <button
                      className="icon-button"
                      onClick={() => changeHistoryPage(Math.max(1, historyPage - 1))}
                      disabled={historyPage === 1 || loadingHistory}
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <span className="page-number">{historyPage}</span>
                    <button
                      className="icon-button"
                      onClick={() => changeHistoryPage(historyPage + 1)}
                      disabled={historyEntries.length < HISTORY_PAGE_SIZE || loadingHistory}
                      aria-label="Next page"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

        </div>
      </main>

      {confirmAction && (
        <div
          className="modal-backdrop confirm-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !deleting &&
              !clearingHistory
            ) {
              setConfirmAction(null);
            }
          }}
        >
          <section
            className="confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-description"
            onMouseDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !deleting && !clearingHistory) {
                setConfirmAction(null);
              }
            }}
          >
            <span className="confirm-icon"><Trash2 size={21} /></span>
            <p className="confirm-eyebrow">CONFIRM ACTION</p>
            <h2 id="confirm-title">
              {confirmAction === "delete-document"
                ? `Delete "${selectedDocument?.title ?? "this document"}"?`
                : "Clear all activity history?"}
            </h2>
            <p id="confirm-description" className="confirm-description">
              {confirmAction === "delete-document"
                ? "This document will be removed from the workspace. Its deletion will be recorded in the activity history."
                : "This permanently removes the activity log. Documents themselves will not be deleted."}
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="cancel-button"
                autoFocus
                disabled={deleting || clearingHistory}
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-button"
                disabled={deleting || clearingHistory}
                onClick={() => {
                  if (confirmAction === "delete-document") {
                    void removeSelectedDocument();
                  } else {
                    void clearAllHistory();
                  }
                }}
              >
                {deleting || clearingHistory
                  ? <LoaderCircle className="spin" size={16} />
                  : <Trash2 size={16} />}
                {deleting || clearingHistory
                  ? "Working..."
                  : confirmAction === "delete-document"
                    ? "Delete document"
                    : "Clear history"}
              </button>
            </div>
          </section>
        </div>
      )}

      {editor && (
        <div className="modal-backdrop" onMouseDown={() => setEditor(null)}>
          <section
            className="document-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <span className="modal-icon"><FileText size={20} /></span>
              <div>
                <h2 id="editor-title">{editor === "edit" ? "Edit document" : "New document"}</h2>
                <p>{editor === "edit" ? "Update the document details and content." : "Create a new document in your workspace."}</p>
              </div>
              <button className="icon-button" onClick={() => setEditor(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={submitDocument}>
              <label className="form-field">
                <span>Document title</span>
                <input
                  required
                  maxLength={160}
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  placeholder="e.g. Meeting notes"
                  autoFocus
                />
              </label>
              <label className="form-field">
                <span>Folder path</span>
                <input
                  required
                  value={form.path}
                  onChange={(event) => setForm({ ...form, path: event.target.value })}
                  placeholder="e.g. Work/Projects"
                />
              </label>
              <label className="form-field">
                <span>Document content</span>
                <textarea
                  required
                  rows={7}
                  value={form.content}
                  onChange={(event) => setForm({ ...form, content: event.target.value })}
                  placeholder="Write your document content here..."
                />
              </label>
              <div className="modal-footer">
                <span><ShieldCheck size={14} /> Stored in your private workspace</span>
                <div>
                  <button type="button" className="cancel-button" onClick={() => setEditor(null)}>Cancel</button>
                  <button type="submit" className="primary-button" disabled={saving}>
                    {saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />}
                    {saving ? "Saving..." : editor === "edit" ? "Save changes" : "Create document"}
                  </button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}

      {notice && (
        <div className={`toast ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
          <span className="toast-icon">{notice.kind === "success" ? <Check size={16} /> : <X size={16} />}</span>
          <span>{notice.message}</span>
          <button onClick={() => setNotice(null)} aria-label="Dismiss notification"><X size={15} /></button>
        </div>
      )}
    </div>
  );
}

export default App;

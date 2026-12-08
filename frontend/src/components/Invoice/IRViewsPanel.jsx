import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText, Search, X } from "lucide-react";
import api from "../../api/axiosInstance";
import CustomPdfViewer from "../pdf/CustomPdfViewer";

const IRViewsPanel = ({ uid, onClose }) => {
    const [files, setFiles] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [searchText, setSearchText] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        if (!uid) return undefined;

        let cancelled = false;
        const loadFiles = async () => {
            setLoading(true);
            setError("");
            setSelectedFile(null);
            try {
                const { data } = await api.get(`/irview/files/${encodeURIComponent(uid)}`);
                if (cancelled) return;
                const results = Array.isArray(data.files) ? data.files : [];
                setFiles(results);
                setSelectedFile(results.find((file) => file.extension === "pdf") ?? null);
            } catch (err) {
                if (cancelled) return;
                console.error("IRVIEWS FILE LIST ERROR:", err);
                setFiles([]);
                setError(err.response?.data?.message || "IRviews files could not be loaded.");
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadFiles();
        return () => {
            cancelled = true;
        };
    }, [uid]);

    const getFileUrl = (file) => `${api.defaults.baseURL}${file.fileUrl}`;

    const openFile = (file) => {
        setSelectedFile(file);
    };

    const downloadSelectedFile = async () => {
        if (!selectedFile) return;
        try {
            setDownloading(true);
            const { data } = await api.get(selectedFile.fileUrl, { responseType: "blob" });
            const objectUrl = URL.createObjectURL(data);
            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = selectedFile.name;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(objectUrl);
        } catch (err) {
            console.error("IRVIEWS FILE DOWNLOAD ERROR:", err);
            setError("The selected file could not be downloaded.");
        } finally {
            setDownloading(false);
        }
    };

    if (!uid) {
        return <div className="irviews-preview-empty">Search a UID to view IR reports.</div>;
    }

    const visibleFiles = files.filter((file) =>
        `${file.name} ${file.path} ${file.extension}`
            .toLowerCase()
            .includes(appliedFilter.trim().toLowerCase())
    );

    return (
        <div className="irviews-layout" role="dialog" aria-modal="true" aria-label={`IRviews for UID ${uid}`}>
            <section className="irviews-preview" aria-label="Inspection report preview">
                {selectedFile?.extension === "pdf" ? (
                    <CustomPdfViewer
                        key={`${uid}-${selectedFile.fileUrl}`}
                        pdfUrl={getFileUrl(selectedFile)}
                    />
                ) : selectedFile ? (
                    <div className="irviews-download-prompt">
                        <FileSpreadsheet size={48} />
                        <strong>{selectedFile.name}</strong>
                        <span>{selectedFile.path}</span>
                        <button type="button" onClick={downloadSelectedFile} disabled={downloading}>
                            <Download size={17} />
                            {downloading ? "Preparing download…" : `Download ${selectedFile.extension.toUpperCase()}`}
                        </button>
                    </div>
                ) : (
                    <div className="irviews-preview-empty">
                        {loading ? "Loading IRviews files…" : "Select a PDF report to preview"}
                    </div>
                )}
            </section>

            <aside className="irviews-results" aria-label="IRviews search results">
                <form
                    className="irviews-search"
                    onSubmit={(event) => {
                        event.preventDefault();
                        setAppliedFilter(searchText);
                    }}
                >
                    <input
                        aria-label="Filter IRviews files"
                        placeholder="Search files..."
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value)}
                    />
                    <button type="submit"><Search size={16} />Search</button>
                    <button type="button" className="irviews-close" onClick={onClose} aria-label="Close IRviews" title="Close">
                        <X size={20} />
                    </button>
                </form>
                <div className="irviews-results-header">
                    <span>IR-W{uid ?? ""}</span>
                    <small>{loading ? "Searching…" : `${visibleFiles.length} result${visibleFiles.length === 1 ? "" : "s"}`}</small>
                </div>
                {error && <p className="irviews-message error-message" role="alert">{error}</p>}
                {!loading && !error && !visibleFiles.length && (
                    <p className="irviews-message">{files.length ? "No files match this filter." : "No files found for this UID."}</p>
                )}
                <div className="irviews-file-list">
                    {visibleFiles.map((file) => {
                        const isSelected = selectedFile?.fileUrl === file.fileUrl;
                        const Icon = file.extension === "pdf" ? FileText : FileSpreadsheet;
                        return (
                            <button
                                type="button"
                                key={file.fileUrl}
                                className={`irviews-file-card ${isSelected ? "selected" : ""}`}
                                onClick={() => openFile(file)}
                                title={file.name}
                            >
                                <span className="irviews-file-name"><Icon size={17} />{file.name}</span>
                                <span><b>Path:</b> {file.path || "—"}</span>
                                <span><b>Modified:</b> {file.modified || "—"}</span>
                                <span><b>Size:</b> {file.size || "—"}</span>
                            </button>
                        );
                    })}
                </div>
            </aside>
        </div>
    );
};

export default IRViewsPanel;

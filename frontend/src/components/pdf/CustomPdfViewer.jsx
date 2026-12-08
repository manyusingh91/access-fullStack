
import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";

import {
    ChevronLeft,
    ChevronRight,
    ZoomIn,
    ZoomOut,
    RotateCw,
    Printer,
    Download
} from "lucide-react";

import "./CustomPdfViewer.css";

// PDF.js worker configuration
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
).toString();

const CustomPdfViewer = ({ pdfUrl }) => {

    const canvasRef = useRef(null);
    const pdfRef = useRef(null);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // STEP 1: Load PDF
    useEffect(() => {
        let cancelled = false;
        let loadingTask;

        const loadPDF = async () => {
            pdfRef.current = null;
            setLoading(true);
            setError("");
            setPage(1);
            setTotalPages(0);
            setZoom(1);
            setRotation(0);

            if (!pdfUrl) {
                setLoading(false);
                return;
            }

            try {
                loadingTask = pdfjsLib.getDocument({
                    url: pdfUrl
                });

                const pdf = await loadingTask.promise;

                if (cancelled) {
                    await pdf.destroy();
                    return;
                }

                pdfRef.current = pdf;
                setTotalPages(pdf.numPages);
                setLoading(false);

            } catch (err) {
                if (!cancelled) {
                    console.error("PDF loading error:", err);
                    setError(
                        "Sorry, PDF is not available."
                    );
                    setLoading(false);
                }
            }
        };

        loadPDF();

        return () => {
            cancelled = true;
            pdfRef.current = null;
            if (loadingTask) {
                loadingTask.destroy();
            }
        };

    }, [pdfUrl]);

    // STEP 2: Render PDF page
    useEffect(() => {
        let cancelled = false;
        let renderTask;

        const renderPDF = async () => {
            if (!pdfRef.current || !canvasRef.current) return;

            try {
                const pdfPage = await pdfRef.current.getPage(page);

                if (cancelled) return;

                const viewport = pdfPage.getViewport({
                    scale: zoom,
                    rotation: rotation
                });

                const canvas = canvasRef.current;
                const context = canvas.getContext("2d");
                const outputScale = window.devicePixelRatio || 1;

                // Keep the displayed page at the selected PDF zoom, while
                // rendering extra pixels on high-density displays for clarity.
                canvas.width = Math.ceil(viewport.width * outputScale);
                canvas.height = Math.ceil(viewport.height * outputScale);
                canvas.style.width = `${Math.ceil(viewport.width)}px`;
                canvas.style.height = `${Math.ceil(viewport.height)}px`;

                renderTask = pdfPage.render({
                    canvasContext: context,
                    viewport,
                    transform: outputScale === 1
                        ? null
                        : [outputScale, 0, 0, outputScale, 0, 0]
                });

                await renderTask.promise;

            } catch (err) {
                if (
                    !cancelled &&
                    err.name !== "RenderingCancelledException"
                ) {
                    console.error("PDF rendering error:", err);
                }
            }
        };

        renderPDF();

        return () => {
            cancelled = true;
            renderTask?.cancel();
        };

    }, [page, zoom, rotation, totalPages]);

    // STEP 3: Toolbar functions
    const previousPage = () => {
        setPage(current => Math.max(1, current - 1));
    };

    const nextPage = () => {
        setPage(current => Math.min(totalPages, current + 1));
    };

    const zoomIn = () => {
        setZoom(current => Math.min(3, current + 0.2));
    };

    const zoomOut = () => {
        setZoom(current => Math.max(0.4, current - 0.2));
    };

    const rotatePDF = () => {
        setRotation(current => (current + 90) % 360);
    };

    const downloadPDF = () => {
        const link = document.createElement("a");

        link.href = pdfUrl;
        link.download = pdfUrl.split("/").pop().split("?")[0];

        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    const printPDF = () => {
        if (!pdfUrl) return;

        const printFrame = document.createElement("iframe");
        printFrame.title = "PDF print frame";
        Object.assign(printFrame.style, {
            position: "fixed",
            right: "0",
            bottom: "0",
            width: "1px",
            height: "1px",
            border: "0",
            opacity: "0"
        });

        let printRequested = false;
        let fallbackTimer;
        const requestPrint = () => {
            if (printRequested) return;
            printRequested = true;
            window.clearTimeout(fallbackTimer);
            try {
                printFrame.contentWindow.focus();
                printFrame.contentWindow.print();
            } catch (err) {
                console.error("PDF print error:", err);
                printFrame.remove();
                setError("Unable to print PDF in this browser.");
            }
        };

        printFrame.onload = () => {
            // Native PDF viewer load events vary between browsers.
            fallbackTimer = window.setTimeout(requestPrint, 1000);
        };
        printFrame.contentWindow?.addEventListener("afterprint", () => {
            window.clearTimeout(fallbackTimer);
            printFrame.remove();
        }, { once: true });

        document.body.appendChild(printFrame);
        printFrame.src = pdfUrl;
    };

    if (loading) {
        return (
            <div className="pdf-message">
                Loading PDF...
            </div>
        );
    }

    if (error) {
        return (
            <div className="pdf-message text-red-600">
                {error}
            </div>
        );
    }

    return (
        <div className="custom-pdf-viewer">

            {/* CUSTOM TOOLBAR */}
            <div className="pdf-toolbar">

                {/* PAGE NAVIGATION */}
                <div className="pdf-toolbar-group">

                    <button
                        onClick={previousPage}
                        disabled={page <= 1}
                        title="Previous page"
                    >
                        <ChevronLeft />
                    </button>

                    <span className="pdf-page-number">
                        {page} / {totalPages}
                    </span>

                    <button
                        onClick={nextPage}
                        disabled={page >= totalPages}
                        title="Next page"
                    >
                        <ChevronRight />
                    </button>

                </div>

                {/* ZOOM CONTROLS */}
                <div className="pdf-toolbar-group">

                    <button
                        onClick={zoomOut}
                        disabled={zoom <= 0.4}
                        title="Zoom out"
                    >
                        <ZoomOut />
                    </button>

                    <span className="pdf-zoom-value">
                        {Math.round(zoom * 100)}%
                    </span>

                    <button
                        onClick={zoomIn}
                        disabled={zoom >= 3}
                        title="Zoom in"
                    >
                        <ZoomIn />
                    </button>

                    <button
                        onClick={rotatePDF}
                        title="Rotate"
                    >
                        <RotateCw />
                    </button>

                </div>

                {/* DOWNLOAD */}
                <div className="pdf-toolbar-group">

                    <button
                        onClick={printPDF}
                        title="Print PDF"
                        aria-label="Print PDF"
                    >
                        <Printer />
                    </button>

                    <button
                        onClick={downloadPDF}
                        title="Download PDF"
                    >
                        <Download />
                    </button>

                </div>

            </div>

            {/* PDF DOCUMENT */}
            <div className="pdf-content">

                <canvas ref={canvasRef} />

            </div>

        </div>
    );
};

export default CustomPdfViewer;

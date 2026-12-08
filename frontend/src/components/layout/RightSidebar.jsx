import { useState } from "react";
import { ExternalLink, FileText, TableProperties, ScanEye } from "lucide-react";
import InvoicePanel from "../Invoice/InvoicePanel";
import IRViewsPanel from "../Invoice/IRViewsPanel";
import CustomPdfViewer from "../pdf/CustomPdfViewer";
import api from "../../api/axiosInstance";

const RightSidebar = ({ order, view, setView }) => {
    const [pdfType, setPdfType] = useState("PC");

    const article = String(order?.ArtOrd ?? "").trim();
    const pdfUrl = /^\d{6,}$/.test(article)
        ? `${api.defaults.baseURL}/api/pdf/${article.slice(0, 6)}/${article}.${pdfType}.pdf`
        : "";

    return (
        <div className="w-full h-full min-h-0 flex flex-col overflow-hidden bg-gray-100">

            {/* HEADER */}
            <div className="flex items-center gap-2 p-2 rounded-t-2xl bg-blue-600 shrink-0 ">
                <button
                    type="button"
                    onClick={() => setView("pdf")}
                    className={`rounded-md px-3 py-1.5 text-sm font-bold text-white cursor-pointer ${view === "pdf" ? "bg-[#062F4F]" : "bg-[#164c75]"}`}
                >
                    <FileText size={15} className="mr-1.5 inline" />
                    Drawing / PDF
                </button>

                <button
                    type="button"
                    onClick={() => setView("table-info")}
                    className={`rounded-md px-3 py-1.5 text-sm font-bold text-white cursor-pointer ${view === "table-info" ? "bg-[#062F4F]" : "bg-[#164c75]"}`}
                >
                    <TableProperties size={15} className="mr-1.5 inline" />
                   UID Process History
                </button>

                <button
                    type="button"
                    onClick={() => setView("irviews")}
                    disabled={!order?.NumOrd}
                    title="Show IRviews files for this UID"
                    className={`rounded-md px-3 py-1.5 text-sm font-bold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${view === "irviews" ? "bg-[#062F4F]" : "bg-[#164c75]"}`}
                >
                    <ScanEye size={15} className="mr-1.5 inline" />
                    IRviews
                </button>

                {/* PC / PT SWITCH */}
                {view === "pdf" && (
                    <div
                        className={`relative flex items-center w-20.5 h-9.5 rounded-full p-1 transition-colors duration-200 ${
                            pdfType === "PC"
                                ? "bg-red-500"
                                : "bg-green-500"
                        }`}
                    >
                        <button
                            type="button"
                            onClick={() =>
                                setPdfType(current =>
                                    current === "PT" ? "PC" : "PT"
                                )
                            }
                            aria-label={`Switch PDF type, currently ${pdfType}`}
                            className="relative w-full h-full flex items-center rounded-full"
                        >
                            <span
                                className={`absolute text-white text-sm font-bold ${
                                    pdfType === "PC"
                                        ? "left-3"
                                        : "right-3"
                                }`}
                            >
                                {pdfType}
                            </span>

                            <span
                                className={`absolute top-0.5 w-7 h-7 rounded-full bg-white shadow-md transition-all duration-200 ${
                                    pdfType === "PC"
                                        ? "right-0.5"
                                        : "left-0.5"
                                }`}
                            />
                        </button>
                    </div>
                )}

                {view === "pdf" && pdfUrl && (
                    <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${pdfType} PDF in a new tab`}
                        title={`Open ${pdfType} PDF in a new tab`}
                        className="ml-auto grid h-9 w-9 place-items-center rounded-md bg-[#062F4F] text-white hover:bg-[#0a426d]"
                    >
                        <ExternalLink size={18} />
                    </a>
                )}

            </div>

            {/* CONTENT */}
            <div className="flex-1 min-h-0 overflow-hidden">

                {view === "table-info" ? (
                    <div className="table-info-layout flex h-full min-h-0 flex-col gap-2 overflow-y-auto p-2">
                        <InvoicePanel
                            key={order?.NumOrd ?? "empty"}
                            uid={order?.NumOrd}
                            mode="all"
                        />
                    </div>
                ) : view === "irviews" ? (
                    <IRViewsPanel
                        key={order?.NumOrd ?? "empty"}
                        uid={order?.NumOrd}
                        onClose={() => setView("pdf")}
                    />
                ) : view !== "pdf" ? (
                    <InvoicePanel uid={order?.NumOrd} activeSection={view} />
                ) : pdfUrl ? (

                    <CustomPdfViewer
                        key={pdfUrl}
                        pdfUrl={pdfUrl}
                    />

                ) : (

                    <div className="h-full flex items-center justify-center">
                        <p className="text-gray-500">
                            Search an order to view PDF
                        </p>
                    </div>

                )}

            </div>

        </div>
    );
};

export default RightSidebar;

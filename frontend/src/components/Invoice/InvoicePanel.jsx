import { useEffect, useState } from "react";
import { FileText, Scale } from "lucide-react";
import { getInvoiceByUid } from "../../api/invoiceApi";
import { formatDate } from "../../utils/formatDate";


const show = (value) => {
    if (value === null || value === undefined || value === "") return "N/A";
    return String(value);
};

const formatFixed = (value, digits = 2) => {
    if (value === null || value === undefined || value === "") return "N/A";
    const num = Number(value);
    return Number.isFinite(num) ? num.toFixed(digits) : "N/A";
};

const formatTime = (value) => {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const suffix = hours >= 12 ? "PM" : "AM";

    hours = hours % 12 || 12;

    return `${hours}:${minutes} ${suffix}`;
};

const daySpan = (start, end) => {
    if (!start || !end) return "";

    const from = new Date(start);
    const to = new Date(end);

    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
        return "";
    }

    const fromDay = Date.UTC(
        from.getFullYear(),
        from.getMonth(),
        from.getDate()
    );
    const toDay = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    const days = Math.round((toDay - fromDay) / 86400000);

    if (!Number.isFinite(days)) return "";

    return `${days} ${Math.abs(days) === 1 ? "Day" : "Days"}`;
};

const duration = (start, end) => {
    if (!start || !end) return "";

    const ms = new Date(end) - new Date(start);

    if (!Number.isFinite(ms) || ms < 0) return "";

    const totalSeconds = Math.floor(ms / 1000);
    const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
    const minutes = String(
        Math.floor((totalSeconds % 3600) / 60)
    ).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");

    return `${hours}:${minutes}:${seconds}`;
};

const cell = "border border-slate-200 px-1.5 py-1 text-center whitespace-nowrap";
const head =
    "border border-blue-500/30 px-1.5 py-1 text-center font-bold whitespace-nowrap";

const InvoicePanel = ({ uid, activeSection = "external", mode = "section" }) => {
    const [invoice, setInvoice] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!uid) return;

        let cancelled = false;

        const load = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await getInvoiceByUid(uid);

                if (!cancelled) {
                    setInvoice(response.data);
                }
            } catch (err) {
                if (cancelled) return;

                console.error("INVOICE ERROR:", err);
                setInvoice(null);

                if (err.response?.status === 404) {
                    setError("Invoice not found for this UID");
                } else {
                    setError("Invoice data could not be fetched");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [uid]);

    if (!uid) {
        return (
            mode === "summary"
                ? <div className="invoice-summary-placeholder">Invoice data appears after UID search</div>
                : <div className="flex min-h-0 flex-1 items-center justify-center bg-[#d7eef8] p-6 text-center">
                    <p className="font-semibold text-slate-600">Search an order to view invoice details</p>
                </div>
        );
    }

    if (loading) {
        return (
            mode === "summary"
                ? <div className="invoice-summary-placeholder">Loading invoice…</div>
                : <div className="flex min-h-0 flex-1 items-center justify-center bg-[#d7eef8]">
                    <p className="font-semibold text-blue-800">Loading invoice...</p>
                </div>
        );
    }

    if (error) {
        return (
            mode === "summary"
                ? <div className="invoice-summary-placeholder text-red-700">{error}</div>
                : <div className="flex min-h-0 flex-1 items-center justify-center bg-[#d7eef8] p-6">
                    <p className="font-semibold text-red-700">{error}</p>
                </div>
        );
    }

    if (!invoice) return null;

    const articles = invoice.articles || [];

    return (
        <div className={`${mode === "summary" ? "invoice-summary" : "min-h-0 flex-1 overflow-auto"} bg-[#f4f8ff] text-[12px] text-slate-900`}>
            {mode === "summary" ? (
                <>
                    <div className="invoice-summary-row">
                        <div className="invoice-detail-chip">
                            <FileText size={25} />
                            <span><strong>Invoice Details</strong><small>{show(invoice.invoiceDetails)}</small></span>
                        </div>
                        <div className="weight-detail-chip">
                            <Scale size={27} />
                            <span><strong>Weight Per Piece</strong><small>{formatFixed(invoice.weight, 2)}</small></span>
                            <b className="invoice-uid-badge">{show(invoice.uid ?? uid)}</b>
                        </div>
                    </div>
                </>
            ) : mode === "section" ? null : (
                <>
            {/* <div className="bg-linear-to-b bg-[#062F4F] py-2 text-center text-xl font-bold text-white">
                <span className="inline-flex items-center gap-2"><FileText size={20} />Invoice Details</span>
            </div> */}

            {/* <div className="flex items-center gap-3 bg-[#071a33] px-3 py-2"> */}
                {/* <div className="min-w-0 flex-1 rounded-full bg-white px-4 py-1.5 text-center font-semibold text-slate-800">
                    {show(invoice.invoiceDetails)}
                </div> */}
                {/* <div className="shrink-0 rounded-md bg-[#1d4f91] px-4 py-1.5 text-lg font-bold text-white">
                    {show(invoice.uid)}
                </div> */}
            {/* </div> */}

            {/* <div className="flex items-stretch gap-3 p-3">
                <div className="w-36 shrink-0 overflow-hidden rounded-md border border-orange-200 bg-white shadow">
                    <div className="bg-[#062F4F] px-2 py-1 text-center text-sm font-bold text-white">
                        <span className="inline-flex items-center justify-center gap-1"><Scale size={15} />Weight Per Piece</span>
                    </div>
                    <div className="px-2 py-2 text-center text-lg font-semibold">
                        {formatFixed(invoice.weight, 2)}
                    </div>
                </div>
            </div> */}

            <div className="overflow-x-auto px-3 pb-3">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-[#075dff] text-white">
                            {[
                                "Element",
                                "Description",
                                "Material",
                                "Grade",
                                "Hardness",
                                "OD",
                                "Length",
                                "ID",
                                "M",
                                "Weight",
                            ].map((label) => (
                                <th key={label} className={head}>
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {articles.length ? (
                            articles.map((art, index) => (
                                <tr
                                    key={`${art.element}-${index}`}
                                    className={index % 2 ? "bg-[#edf4ff]" : "bg-white"}
                                >
                                    <td className={cell}>{show(art.element)}</td>
                                    <td className={cell}>{show(art.description)}</td>
                                    <td className={cell}>{show(art.material)}</td>
                                    <td className={cell}>{show(art.grade)}</td>
                                    <td className={cell}>{show(art.hardness)}</td>
                                    <td className={cell}>{show(art.od)}</td>
                                    <td className={cell}>{show(art.length)}</td>
                                    <td className={cell}>{show(art.id)}</td>
                                    <td className={cell}>{show(art.model)}</td>
                                    <td className={cell}>
                                        {formatFixed(art.weight, 2)}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <EmptyRow columns={10} />
                        )}
                    </tbody>
                </table>
            </div>
                </>
            )}

            {(mode === "all" || (mode === "section" && activeSection === "external")) && <>
            <SectionTitle color="bg-[#062F4F]">CARBIDE ORDER HISTORY</SectionTitle>
            <div className="overflow-x-auto px-3 pb-3">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-[#075dff] text-white">
                            {["UID", "Element", "Grade", "OD", "Length", "ID", "QTY"].map((label) => (
                                <th key={label} className={head}>{label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.carbideOrderHistory?.length ? (
                            invoice.carbideOrderHistory.map((row, index) => (
                                <tr key={`${row.uid}-${index}`} className={index % 2 ? "bg-[#edf4ff]" : "bg-white"}>
                                    <td className={cell}>{show(row.uid)}</td>
                                    <td className={cell}>{show(row.element)}</td>
                                    <td className={cell}>{show(row.grade)}</td>
                                    <td className={cell}>{show(row.od)}</td>
                                    <td className={cell}>{show(row.length)}</td>
                                    <td className={cell}>{show(row.id)}</td>
                                    <td className={cell}>{show(row.qty)}</td>
                                </tr>
                            ))
                        ) : (
                            <EmptyRow columns={7} />
                        )}
                    </tbody>
                </table>
            </div>
            <SectionTitle color="bg-[#062F4F]">EXTERNAL STEPS</SectionTitle>
            <div className="overflow-x-auto px-3 pb-3">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-[#075dff] text-white">
                            {[
                                "StepNo",
                                "Piece",
                                "QtyPiece",
                                "OrderDate",
                                "RecevdDate",
                                "CodProExt",
                                "Price",
                                "Challan",
                                "Time Taken",
                            ].map((label) => (
                                <th key={label} className={head}>
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.externalSteps?.length ? (
                            invoice.externalSteps.map((row, index) => (
                                <tr
                                    key={`${row.stepNo}-${index}`}
                                    className="bg-white"
                                >
                                    <td className={cell}>{show(row.stepNo)}</td>
                                    <td className={cell}>{show(row.piece)}</td>
                                    <td className={cell}>{show(row.qtyPiece)}</td>
                                    <td className={cell}>
                                        {formatDate(row.orderDate)}
                                    </td>
                                    <td className={cell}>
                                        {formatDate(row.receivedDate)}
                                    </td>
                                    <td className={cell}>
                                        {show(row.codProExt)}
                                    </td>
                                    <td className={cell}>{show(row.price)}</td>
                                    <td className={cell}>{show(row.challan)}</td>
                                    <td className={cell}>
                                        {daySpan(
                                            row.orderDate,
                                            row.receivedDate
                                        )}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <EmptyRow columns={9} />
                        )}
                    </tbody>
                </table>
            </div>
            </>}

            {(mode === "all" || (mode === "section" && activeSection === "internal")) && <>
            <SectionTitle color="bg-[#062F4F]">INTERNAL STEPS</SectionTitle>
            <div className="overflow-x-auto px-3 pb-3">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-[#075dff] text-white">
                            {[
                                "StepNo",
                                "Start_Time",
                                "End_Time",
                                "Time_Taken",
                                "OpetrNum",
                                "Machine Name",
                                "QtyPiece",
                                "Size",
                            ].map((label) => (
                                <th key={label} className={head}>
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.internalSteps?.length ? (
                            invoice.internalSteps.map((row, index) => (
                                <tr
                                    key={`${row.stepNo}-${row.startTime}-${index}`}
                                    className="bg-white"
                                >
                                    <td className={cell}>{show(row.stepNo)}</td>
                                    <td className={cell}>
                                        {formatDate(row.startTime)}
                                    </td>
                                    <td className={cell}>
                                        {formatDate(row.endTime)}
                                    </td>
                                    <td className={cell}>
                                        {duration(row.startTime, row.endTime)}
                                    </td>
                                    <td
                                        className={`${cell} cursor-help`}
                                        title={row.operatorName || "Operator name unavailable"}
                                    >
                                        {show(row.operatorNum)}
                                    </td>
                                    <td className={`${cell} text-left`}>
                                        {show(row.machineName)}
                                    </td>
                                    <td className={cell}>{show(row.qtyPiece)}</td>
                                    <td className={cell}>{show(row.size)}</td>
                                </tr>
                            ))
                        ) : (
                            <EmptyRow columns={8} />
                        )}
                    </tbody>
                </table>
            </div>
            </>}

            {(mode === "all" || (mode === "section" && activeSection === "tracking")) && <>
            <SectionTitle color="bg-[#062F4F]">TRACKING</SectionTitle>
            <div className="overflow-x-auto px-3 pb-4">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-[#075dff] text-white">
                            {[
                                "UID",
                                "Section Name",
                                "Date",
                                "Time",
                                "Device Name",
                            ].map((label) => (
                                <th key={label} className={head}>
                                    {label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {invoice.tracking?.length ? (
                            invoice.tracking.map((row, index) => (
                                <tr
                                    key={`${row.uid}-${row.recordDate}-${index}`}
                                    className="bg-[#f3e8ff]"
                                >
                                    <td className={cell}>{show(row.uid)}</td>
                                    <td className={cell}>
                                        {show(row.sectionName)}
                                    </td>
                                    <td className={cell}>
                                        {formatDate(row.recordDate)}
                                    </td>
                                    <td className={cell}>
                                        {formatTime(row.recordDate)}
                                    </td>
                                    <td className={cell}>
                                        {show(row.deviceName)}
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <EmptyRow columns={5} />
                        )}
                    </tbody>
                </table>
            </div>
            </>}
        </div>
    );
};

const SectionTitle = ({ color, children }) => (
    <div
        className={`${color} mx-3 mb-1 rounded-sm px-2 py-1 text-sm font-bold text-white`}
    >
        {children}
    </div>
);

const EmptyRow = ({ columns }) => (
    <tr className="bg-white">
        <td className={`${cell} text-slate-500`} colSpan={columns}>
            No records
        </td>
    </tr>
);

export default InvoicePanel;

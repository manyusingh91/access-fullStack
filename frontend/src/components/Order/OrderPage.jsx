import { useEffect, useRef, useState } from "react";
import { Layers3, ChevronRight, ChevronLeft, Mic } from "lucide-react";
import { findOrderByFields, getRelatedUIDs, searchOrders } from "../../api/orderApi";
import OrderSearch from "./OrderSearch";
import OrderDetails from "./OrderDetails";
import OrderDates from "./OrderDates";
import OrderQuantity from "./OrderQuantity";
import OrderFooter from "./OrderFooter";
import InvoicePanel from "../Invoice/InvoicePanel";

const OrderPage = ({ setParentOrder }) => {
    const [order, setOrder] = useState(null);
    const [relatedUIDs, setRelatedUIDs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [uidQuery, setUidQuery] = useState("");
    const [uidFilter, setUidFilter] = useState("");
    const [uidListOpen, setUidListOpen] = useState(false);
    const [notFoundMessage, setNotFoundMessage] = useState("");
    const uidInputRef = useRef(null);

    useEffect(() => {
        let cancelled = false;
        if (!order?.PinOrd) return () => { cancelled = true; };
        getRelatedUIDs(order.PinOrd)
            .then(({ data }) => { if (!cancelled) setRelatedUIDs(Array.isArray(data) ? data : []); })
            .catch((err) => {
                console.error("RELATED UID ERROR:", err);
                if (!cancelled) setRelatedUIDs([{ NumOrd: order.NumOrd, Location: order.Location }]);
            });
        return () => { cancelled = true; };
    }, [order]);

    useEffect(() => {
        if (order) document.title = `UID: ${order.NumOrd ?? order.ID ?? ""}`;
    }, [order]);

    useEffect(() => {
        if (!notFoundMessage) return undefined;
        const timeout = window.setTimeout(() => setNotFoundMessage(""), 4500);
        return () => window.clearTimeout(timeout);
    }, [notFoundMessage]);

    const runSearch = async (request) => {
        try {
            setLoading(true);
            setError("");
            setNotFoundMessage("");
            setOrder(null);
            setParentOrder(null);
            const { data } = await request();
            setOrder(data);
            setParentOrder(data);
            setUidQuery(String(data.NumOrd ?? data.ID ?? ""));
        } catch (err) {
            console.error("SEARCH ERROR:", err);
            setOrder(null);
            setParentOrder(null);
            setRelatedUIDs([]);
            if (err.response?.status === 404) {
                setNotFoundMessage("UID does not exist — data not found.");
            } else {
                setError("Order data could not be fetched from database");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleFieldSearch = (filters) => runSearch(() => findOrderByFields(filters));
    const handleUidSearch = (uid) => runSearch(() => searchOrders("orderId", uid));
    const submitUidSearch = (event) => {
        event.preventDefault();
        if (uidQuery.trim()) handleUidSearch(uidQuery.trim());
    };

    const moveRelatedUID = (direction) => {
        if (!visibleUIDs.length) return;
        const currentIndex = visibleUIDs.findIndex(
            (item) => String(item.NumOrd) === String(order?.NumOrd)
        );
        const nextIndex = currentIndex < 0
            ? (direction > 0 ? 0 : visibleUIDs.length - 1)
            : (currentIndex + direction + visibleUIDs.length) % visibleUIDs.length;
        const next = visibleUIDs[nextIndex];
        if (next) handleUidSearch(next.NumOrd);
    };

    const startVoiceSearch = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            uidInputRef.current?.focus();
            return;
        }
        const recognition = new SpeechRecognition();
        recognition.lang = "en-IN";
        recognition.onresult = (event) => {
            const spokenUID = event.results[0][0].transcript.replace(/\D/g, "");
            if (spokenUID) {
                setUidQuery(spokenUID);
                handleUidSearch(spokenUID);
            }
        };
        recognition.start();
    };

    const visibleUIDs = order?.PinOrd
        ? relatedUIDs
        : order
            ? [{ NumOrd: order.NumOrd, Location: order.Location }]
            : [];
    const currentUIDIndex = visibleUIDs.findIndex(
        (item) => String(item.NumOrd) === String(order?.NumOrd)
    );
    const filteredUIDs = visibleUIDs.filter((item) =>
        `${item.NumOrd ?? ""} ${item.Location ?? ""}`
            .toLowerCase()
            .includes(uidFilter.trim().toLowerCase())
    );

    return (
        <div className="order-workspace">
            {!uidListOpen && <nav className="uid-icon-rail" aria-label="Order tools">
                <button
                    type="button"
                    className={`uid-rail-icon ${!uidListOpen ? "active" : ""}`}
                    onClick={() => setUidListOpen((open) => !open)}
                    aria-label={uidListOpen ? "Hide UID list" : "Show UID list"}
                    aria-expanded={uidListOpen}
                    title="UID list"
                >
                    <Layers3 size={19} />
                </button>
            </nav>}
            {uidListOpen && (
                <aside className="uid-panel">
                <div className="uid-panel-heading">
                    <span>UID List <small>{currentUIDIndex >= 0 ? `(${currentUIDIndex + 1}/${visibleUIDs.length})` : ""}</small></span>
                    <button
                        type="button"
                        className="uid-panel-toggle"
                        onClick={() => setUidListOpen(false)}
                        aria-label="Hide UID list"
                        title="Hide UID list"
                    >
                        <ChevronLeft size={20} />
                    </button>
                </div>
                <input
                    className="uid-list-filter"
                    type="search"
                    aria-label="Filter UID list"
                    placeholder="Filter UID / location..."
                    value={uidFilter}
                    onChange={(event) => setUidFilter(event.target.value)}
                />
                <div className="uid-list">
                    {filteredUIDs.map((item) => (
                        <button
                            type="button"
                            key={item.NumOrd}
                            onClick={() => String(item.NumOrd) !== String(order?.NumOrd) && handleUidSearch(item.NumOrd)}
                            disabled={loading}
                            className={`uid-item ${String(item.NumOrd) === String(order?.NumOrd) ? "active" : ""}`}
                        >
                            <span>{item.NumOrd} | {item.Location ?? "—"}</span>
                            {String(item.NumOrd) === String(order?.NumOrd) && <span aria-hidden>›</span>}
                        </button>
                    ))}
                    {!visibleUIDs.length && <p className="uid-empty">Search a UID to load related orders</p>}
                    {!!visibleUIDs.length && !filteredUIDs.length && <p className="uid-empty">No matching UIDs</p>}
                </div>
                </aside>
            )}

            <section className="order-content">
                <div className="order-titlebar">
                    <Layers3 size={20} />
                    <form className="uid-title-search" onSubmit={submitUidSearch}>
                        <span>UID :</span>
                        <input
                            ref={uidInputRef}
                            aria-label="Search UID"
                            value={uidQuery}
                            onChange={(event) => setUidQuery(event.target.value)}
                            placeholder="Enter UID"
                            inputMode="numeric"
                            disabled={loading}
                        />
                    </form>
                    <div className="titlebar-actions">
                        <button type="button" aria-label="Previous related UID" onClick={() => moveRelatedUID(-1)} disabled={visibleUIDs.length < 2 || loading}><ChevronLeft /></button>
                        <button type="button" aria-label="Next related UID" onClick={() => moveRelatedUID(1)} disabled={visibleUIDs.length < 2 || loading}><ChevronRight /></button>
                        <button type="button" aria-label="Voice UID search" onClick={startVoiceSearch}><Mic /></button>
                    </div>
                </div>
                <OrderSearch key={order?.NumOrd ?? "empty"} onFieldSearch={handleFieldSearch} loading={loading} order={order} />
                {loading && <div className="state-message">Loading order…</div>}
                {error && <div className="state-message error-message" role="alert">{error}</div>}
                {!loading && !error && order && (
                    <div className="order-data">
                        <OrderDetails order={order} />
                        <OrderDates order={order} />
                        <OrderQuantity order={order} />
                        <OrderFooter order={order} />
                        <InvoicePanel uid={order?.NumOrd} mode="summary" />
                    </div>
                )}
                {!loading && !error && !order && (
                    <div className="state-message">Search by UID, Article No, Worles PO, PT Number, Customer Reference, or Customer Drawing.</div>
                )}
            </section>
            {notFoundMessage && (
                <div className="uid-error-toast" role="alert" aria-live="assertive">
                    {notFoundMessage}
                </div>
            )}
        </div>
    );
};

export default OrderPage;

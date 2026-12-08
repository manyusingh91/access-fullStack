
import { useEffect, useState } from "react";
import { getOrderSuggestions } from "../../api/orderApi";
import { Layers3, ShoppingCart, Tag, UserRound, DraftingCompass } from "lucide-react";

const EMPTY_FIELDS = {
    article: "",
    worlesPo: "",
    ptNumber: "",
    custReference: "",
    custDrawing: "",
};

const FIELD_CONFIG = {
    article: {
        label: "Article No",
        apiField: "article",
        resultKey: "ArtOrd",
        Icon: Layers3,
    },
    worlesPo: {
        label: "Worles PO",
        apiField: "worlesPo",
        resultKey: "WorlesPO",
        Icon: ShoppingCart,
    },
    ptNumber: {
        label: "PT Number",
        apiField: "ptNumber",
        resultKey: "PinOrd",
        Icon: Tag,
    },
    custReference: {
        label: "Cust. Reference",
        apiField: "custReference",
        resultKey: "PedPed",
        Icon: UserRound,
    },
    custDrawing: {
        label: "Cust. Drawing",
        apiField: "custDrawing",
        resultKey: "PlaOrd",
        Icon: DraftingCompass,
    },
};

const getSuggestionValue = (order, fieldName) => {
    const config = FIELD_CONFIG[fieldName];

    if (fieldName === "worlesPo") {
        return order.WorlesPO ?? order.WorlesPo ?? "";
    }

    return order[config.resultKey] ?? "";
};

const OrderSearch = ({
    onFieldSearch,
    loading,
    order,
}) => {
    const [fields, setFields] = useState(() => order ? {
        article: order.ArtOrd ?? "",
        worlesPo: order.WorlesPO ?? order.WorlesPo ?? "",
        ptNumber: order.PinOrd ?? "",
        custReference: order.PedPed ?? "",
        custDrawing: order.PlaOrd ?? "",
    } : EMPTY_FIELDS);
    const [editedFields, setEditedFields] = useState({});
    const [activeField, setActiveField] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [suggestionLoading, setSuggestionLoading] = useState(false);

    // Load autocomplete suggestions for the field being edited.
    useEffect(() => {
        if (!activeField || loading || !editedFields[activeField]) return;

        const query = String(fields[activeField] ?? "").trim();

        if (query.length < 2) {
            return;
        }

        let cancelled = false;

        const timer = setTimeout(async () => {
            try {
                setSuggestionLoading(true);

                const config = FIELD_CONFIG[activeField];
                const results = await getOrderSuggestions(
                    config.apiField,
                    query
                );

                if (!cancelled) {
                    setSuggestions(results.slice(0, 8));
                }
            } catch (error) {
                if (!cancelled) {
                    console.error("AUTOCOMPLETE ERROR:", error);
                    setSuggestions([]);
                }
            } finally {
                if (!cancelled) {
                    setSuggestionLoading(false);
                }
            }
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [activeField, fields, editedFields, loading]);

    const updateField = (name, value) => {
        setSuggestions([]);
        setSuggestionLoading(false);
        setFields((current) => ({
            ...current,
            [name]: value,
        }));

        setEditedFields((current) => ({
            ...current,
            [name]: true,
        }));

        setActiveField(name);
    };

    const handleFieldSubmit = (event) => {
        event.preventDefault();

        if (loading) return;

        const source =
            Object.keys(editedFields).length > 0
                ? Object.fromEntries(
                      Object.entries(fields).filter(
                          ([name]) => editedFields[name]
                      )
                  )
                : fields;

        const filters = Object.fromEntries(
            Object.entries(source).filter(
                ([, value]) => String(value).trim() !== ""
            )
        );

        if (Object.keys(filters).length === 0) return;

        setActiveField("");
        setSuggestions([]);

        onFieldSearch(filters);
    };

    const handleFieldKeyDown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();

            if (suggestions.length > 0 && activeField) {
                selectSuggestion(suggestions[0], activeField);
                return;
            }

            handleFieldSubmit(event);
        }

        if (event.key === "Escape") {
            setActiveField("");
            setSuggestions([]);
        }
    };

    const selectSuggestion = (suggestion, fieldName) => {
        const orderId = suggestion.NumOrd ?? suggestion.ID;

        if (orderId === undefined || orderId === null || orderId === "") {
            return;
        }

        setFields((current) => ({
            ...current,
            [fieldName]: String(getSuggestionValue(suggestion, fieldName)),
        }));

        setEditedFields({});
        setActiveField("");
        setSuggestions([]);

        // Load the selected order using its order number.
        onFieldSearch({ orderId: String(orderId) });
    };

    const inputClass =
        "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

    const renderField = (name, label, extraClass = "") => {
        const Icon = FIELD_CONFIG[name].Icon;
        const isActive = activeField === name;
        const visibleSuggestions =
            isActive && suggestions.length > 0 && !loading;

        return (
            <label className="search-field relative" key={name}>
                <Icon size={22} className="search-field-icon shrink-0 text-blue-600" />
                <span className="search-field-copy">
                    <span className="search-field-label">{label}</span>
                <input
                    type="text"
                    placeholder="Enter value..."
                    value={fields[name]}
                    disabled={loading}
                    autoComplete="off"
                    onFocus={() => {
                        if (editedFields[name]) {
                            setActiveField(name);
                        }
                    }}
                    onChange={(event) => {
                        updateField(name, event.target.value);
                    }}
                    onKeyDown={handleFieldKeyDown}
                    onBlur={() => {
                        // Delay closing so a suggestion can be clicked.
                        setTimeout(() => {
                            setActiveField((current) =>
                                current === name ? "" : current
                            );
                        }, 150);
                    }}
                    className={`${inputClass} ${extraClass}`}
                />
                </span>

                {isActive && suggestionLoading && (
                    <div className="absolute left-0 right-0 top-full z-20 mt-1 rounded-lg bg-white p-3 text-sm text-gray-500 shadow-lg">
                        Loading suggestions...
                    </div>
                )}

                {visibleSuggestions && (
                    <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                        {suggestions.map((item, index) => {
                            const itemId = item.NumOrd ?? item.ID;
                            const fieldValue = getSuggestionValue(item, name);

                            return (
                                <button
                                    key={`${itemId}-${index}`}
                                    type="button"
                                    disabled={loading}
                                    onMouseDown={(event) => {
                                        event.preventDefault();
                                    }}
                                    onClick={() => {
                                        selectSuggestion(item, name);
                                    }}
                                    className="block w-full border-b border-gray-100 px-3 py-2 text-left text-sm cursor-pointer hover:bg-[#ffdb69] last:border-b-4 rounded-xl "
                                >
                                    <span className="block font-semibold text-blue-900">
                                        {String(fieldValue || "(No value)")}
                                    </span>

                                    <span className="block text-xs text-gray-500">
                                        Order No: {String(item.NumOrd ?? "N/A")}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </label>
        );
    };

    return (
        <div className="search-panel">
            {/* Field search: press Enter in any field */}
            <form onSubmit={handleFieldSubmit} className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                    {renderField("article", "Article No")}
                    {renderField("worlesPo", "Worles PO")}
                    {renderField(
                        "ptNumber",
                        "PT Number",
                        "border-red-500"
                    )}
                </div>

                <div className="customer-search-grid">
                    <section className="customer-search-card">
                        {/* <h3><UserRound size={17} />Customer Information</h3> */}
                        {renderField("custReference", "Cust.Reference")}
                        <div className="customer-search-static"><strong>Ref SteelCut</strong><span>:</span><b>{order?.RefCorte ?? "N/A"}</b></div>
                    </section>
                    <section className="customer-search-card">
                        {/* <h3><DraftingCompass size={17} />Drawing &amp; Marking</h3> */}
                        {renderField("custDrawing", "Cust.Drawing")}
                        <div className="customer-search-static"><strong>Marking On Piece</strong><span>:</span><b>{order?.MarPie ?? "N/A"}</b></div>
                    </section>
                </div>
            </form>
        </div>
    );
};

export default OrderSearch;

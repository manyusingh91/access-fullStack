import { Tag, DollarSign, IndianRupee, Euro, Star, FileText, MapPin } from "lucide-react";

const OrderFooter = ({ order }) => {
    const currencyIcon = {
        "$": DollarSign,
        Rs: IndianRupee,
        EU: Euro,
    }[order.Divisa] || Tag;

    const fields = [
        ["New Rate", order.PreOrd, currencyIcon],
        ["Points", order.Puntos, Star],
        ["Datos", order.Datos, FileText],
        ["Location", order.Location, MapPin],
    ];
    const location = {
        "7": { value: "AWT", className: "location-awt" },
        "1": { value: "AWS1", className: "location-aws1" },
        "2": { value: "AWS2", className: "location-aws2" },
    }[String(order.Location)] || { value: order.Location, className: "" };

    return (
        <div className="data-grid">

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

                {fields.map(([label, value, Icon]) => (

                    <div className="data-tile" key={label}>
                        <Icon className={`data-tile-icon ${label === "Location" ? "location-icon" : ""}`} size={24} />
                        <div className="data-tile-copy">
                            <label>{label}</label>
                            <div className={`data-value ${label === "Location" ? location.className : ""}`}>
                                {label === "Location"
                                    ? location.value ?? "N/A"
                                    : value === null || value === undefined || value === " "
                                        ? "N/A"
                                        : value}
                            </div>
                        </div>

                    </div>

                ))}

            </div>

        </div>
    );
};

export default OrderFooter;

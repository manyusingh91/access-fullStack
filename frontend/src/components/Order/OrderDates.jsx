import { formatDate } from "../../utils/formatDate";
import { CalendarDays, Truck, CirclePlay, Flag } from "lucide-react";

const OrderDates = ({ order }) => {

    const fields = [
        ["Order Date", order.FecPed, CalendarDays],
        ["Delivery Date", order.EntOrd, Truck],
        ["Start Date", order.LanOrd, CirclePlay],
        ["End Date", order.FinOrd, Flag],
    ];

    return (
        <div className="data-grid">

            <div className="data-date-grid grid grid-cols-2 md:grid-cols-4 gap-2">

                {fields.map(([label, value, Icon]) => (

                    <div className="data-tile" key={label}>
                        <Icon className="data-tile-icon" size={23} />
                        <div className="data-tile-copy">
                            <label>{label}</label>
                            <div className="data-value">{formatDate(value)}</div>
                        </div>

                    </div>

                ))}

            </div>

        </div>
    );
};

export default OrderDates;

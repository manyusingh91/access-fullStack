import { Box, Boxes, History, PieChart } from "lucide-react";

const OrderQuantity = ({ order }) => {

    const fields = [
        ["Qty", order.PieOrd, Box],
        ["DQty", order.EntCli, Boxes],
        ["Pending Qty", order.PendingOrder, History],
        ["Discount %", order.DtoOrd, PieChart],
    ];

    return (
        <div className="data-grid">

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">

                {fields.map(([label, value, Icon]) => (

                    <div className="data-tile" key={label}>
                        <Icon className="data-tile-icon" size={24} />
                        <div className="data-tile-copy">
                            <label>{label}</label>
                            <div className="data-value text-center font-bold">{value ?? "-"}</div>
                        </div>

                    </div>

                ))}

            </div>

        </div>
    );
};

export default OrderQuantity;

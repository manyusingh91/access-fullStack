import { MessageCircleMore } from "lucide-react";

const OrderDetails = ({ order }) => (
    <div className="observation-strip">
        <MessageCircleMore size={19} />
        <strong>Observation</strong>
        <span>{order.Observaciones ?? "N/A"}</span>
    </div>
);

export default OrderDetails;

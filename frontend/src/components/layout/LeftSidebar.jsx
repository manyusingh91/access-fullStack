import OrderPage from "../Order/OrderPage";

const LeftSidebar = ({ setOrder }) => {

    return (
        <div className="w-full h-full">

            {/* CHANGE 2: Pass setOrder to OrderPage */}
            <OrderPage
                setParentOrder={setOrder}
            />

        </div>
    );
};

export default LeftSidebar;

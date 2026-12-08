import { useState } from "react";
import LeftSidebar from "./components/layout/LeftSidebar";
import RightSidebar from "./components/layout/RightSidebar";

function App() {
    const [order, setOrder] = useState(null);
    const [infoView, setInfoView] = useState("pdf");

    return (
        <div className={`steel-app flex h-screen w-full flex-col overflow-hidden ${order?.Location != null ? `location-theme-${order.Location}` : ""}`}>
            {/* <header className="steel-header">
                <div className="steel-brand"><Box /><span>Only Steel</span></div>
                <div className="global-search"><Search size={16} /><span>Search UID / Article / PT Number...</span></div>
                <div className="header-actions">
                    <span className="header-date"><CalendarDays size={16} />{new Date().toLocaleDateString("en-GB")}</span>
                    <Printer size={19} /><Download size={19} /><Bell size={19} /><UserCircle className="header-user" size={26} />
                </div>
            </header> */}
            <main className="steel-main">
                <div className="main-orders">
                    <LeftSidebar
                        setOrder={setOrder}
                    />
                </div>
                <div className="main-document">
                    <RightSidebar order={order} view={infoView} setView={setInfoView} />
                </div>
            </main>
        </div>
    );
}

export default App;

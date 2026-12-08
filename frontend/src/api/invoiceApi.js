import api from "./axiosInstance";

export const getInvoiceByUid = (uid) => {
    return api.get(`/api/invoice/${encodeURIComponent(uid)}`);
};

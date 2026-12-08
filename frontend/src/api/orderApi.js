
import api from "./axiosInstance";

export const getOrderById = (id) => {
    return api.get(`/api/orders/${encodeURIComponent(id)}`);
};

export const getRelatedUIDs = (ptNumber) => {
    return api.get("/api/orders/related", { params: { ptNumber } });
};

export const searchOrders = (field, q) => {
    return api.get("/api/orders/search", {
        params: {
            field,
            q,
            single: 1,
        },
        timeout: 30000,
    });
};

export const findOrderByFields = (filters) => {
    return api.get("/api/orders/search", {
        params: {
            ...filters,
            single: 1,
        },
        timeout: 30000,
    });
};

// Autocomplete suggestions using the existing search endpoint.
export const getOrderSuggestions = async (field, q) => {
    const response = await api.get("/api/orders/search", {
        params: {
            field,
            q,
        },
        timeout: 10000,
    });

    return Array.isArray(response.data?.matches)
        ? response.data.matches
        : [];
};

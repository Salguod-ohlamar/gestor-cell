import { apiRequest } from './http.js';

export const getSalesByUserReport = ({ userId, startDate, endDate }) => {
    const query = new URLSearchParams({ userId, startDate, endDate });
    return apiRequest(`/api/reports/sales-by-user?${query}`);
};

export const getDreReport = ({ startDate, endDate }) => {
    const query = new URLSearchParams({ startDate, endDate });
    return apiRequest(`/api/reports/dre?${query}`);
};

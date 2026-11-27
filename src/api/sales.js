import { apiRequest } from './http.js';

export const listSales = () => apiRequest('/api/sales');

export const createSale = (sale) => apiRequest('/api/sales', {
    method: 'POST',
    body: sale,
});

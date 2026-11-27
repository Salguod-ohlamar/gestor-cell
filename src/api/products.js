import { apiRequest } from './http.js';

export const listProducts = () => apiRequest('/api/products', { auth: false });

export const listInternalProducts = () => apiRequest('/api/products/internal');

export const createProduct = (product) => apiRequest('/api/products', {
    method: 'POST',
    body: product,
});

export const updateProduct = (id, product) => apiRequest(`/api/products/${id}`, {
    method: 'PUT',
    body: product,
});

export const deleteProduct = (id) => apiRequest(`/api/products/${id}`, {
    method: 'DELETE',
});

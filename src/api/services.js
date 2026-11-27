import { apiRequest } from './http.js';

export const listServices = () => apiRequest('/api/services', { auth: false });

export const listInternalServices = () => apiRequest('/api/services/internal');

export const createService = (service) => apiRequest('/api/services', {
    method: 'POST',
    body: service,
});

export const updateService = (id, service) => apiRequest(`/api/services/${id}`, {
    method: 'PUT',
    body: service,
});

export const deleteService = (id) => apiRequest(`/api/services/${id}`, {
    method: 'DELETE',
});

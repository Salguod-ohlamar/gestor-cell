import { apiRequest } from './http.js';

export const listClients = () => apiRequest('/api/clients');

export const searchClientByCpf = (cpf) => apiRequest(`/api/clients/search?cpf=${encodeURIComponent(cpf)}`);

export const updateClient = (id, client) => apiRequest(`/api/clients/${id}`, {
    method: 'PUT',
    body: client,
});

export const deleteClient = (id) => apiRequest(`/api/clients/${id}`, {
    method: 'DELETE',
});

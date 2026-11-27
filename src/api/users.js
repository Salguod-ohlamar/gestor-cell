import { apiRequest } from './http.js';

export const listUsers = () => apiRequest('/api/users');

export const createUser = (user) => apiRequest('/api/users/register', {
    method: 'POST',
    body: user,
});

export const updateUser = (id, user) => apiRequest(`/api/users/${id}`, {
    method: 'PUT',
    body: user,
});

export const deleteUser = (id) => apiRequest(`/api/users/${id}`, {
    method: 'DELETE',
});

export const resetUserPassword = (id) => apiRequest(`/api/users/${id}/reset-password`, {
    method: 'POST',
});

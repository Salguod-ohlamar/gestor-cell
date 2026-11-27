import { apiRequest } from './http.js';

export const login = (credentials) => apiRequest('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: credentials,
});

export const recoverPassword = (details) => apiRequest('/api/auth/recover', {
    method: 'POST',
    auth: false,
    body: details,
});

export const getCurrentSession = () => apiRequest('/api/auth/session');

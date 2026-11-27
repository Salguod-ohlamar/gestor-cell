import { apiRequest } from './http.js';

export const getPublicHomepageSettings = () => apiRequest('/api/homepage-settings', { auth: false });

export const updateHomepageSettings = productsPerCategory => apiRequest('/api/homepage-settings', {
    method: 'PUT',
    body: { productsPerCategory },
});

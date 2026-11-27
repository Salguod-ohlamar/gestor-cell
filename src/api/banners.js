import { apiRequest } from './http.js';

export const listPublicBanners = () => apiRequest('/api/banners', { auth: false });
export const listBanners = () => apiRequest('/api/banners/all');

export const createBanner = (banner) => apiRequest('/api/banners', {
    method: 'POST',
    body: banner,
});

export const updateBanner = (id, banner) => apiRequest(`/api/banners/${id}`, {
    method: 'PUT',
    body: banner,
});

export const deleteBanner = (id) => apiRequest(`/api/banners/${id}`, {
    method: 'DELETE',
});

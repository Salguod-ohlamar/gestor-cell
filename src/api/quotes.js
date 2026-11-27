import { apiRequest } from './http.js';

const queryString = params => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.set(key, String(value));
        }
    });
    return searchParams.toString();
};

export const searchQuoteCatalog = params => (
    apiRequest(`/api/quotes/catalog?${queryString(params)}`)
);

export const listQuotes = params => (
    apiRequest(`/api/quotes?${queryString(params)}`)
);

export const createQuote = quote => apiRequest('/api/quotes', {
    method: 'POST',
    body: quote,
});

export const deleteQuote = id => apiRequest(`/api/quotes/${id}`, {
    method: 'DELETE',
});

export const convertQuoteToSale = (id, paymentMethod) => apiRequest(`/api/quotes/${id}/convert`, {
    method: 'POST',
    body: { paymentMethod },
});

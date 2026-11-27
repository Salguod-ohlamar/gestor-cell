const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const apiRequest = async (path, { auth = true, headers: customHeaders = {}, ...options } = {}) => {
    const headers = { ...customHeaders };
    const token = auth && typeof localStorage !== 'undefined'
        ? localStorage.getItem('boycell-token')
        : null;

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let body = options.body;
    if (body && typeof body !== 'string') {
        headers['Content-Type'] = headers['Content-Type'] || 'application/json';
        body = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${path}`, { ...options, headers, body });
    const responseText = await response.text();
    let data = null;

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            data = responseText;
        }
    }

    if (!response.ok) {
        const message = typeof data === 'string' ? data : data?.message;
        const error = new Error(message || `A solicitação falhou (${response.status}).`);
        error.status = response.status;
        throw error;
    }

    return data;
};

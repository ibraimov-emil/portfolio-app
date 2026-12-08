import axios from 'axios';
import { getCookie } from '@/lib/cookies';
import { getPythonApiBase } from '@/lib/python-api';
import { ensureCsrfToken } from '@/services/csrf';

const MARKETPLACE_PATH = '/api/marketplace/';

export const api = axios.create({
    baseURL: `${getPythonApiBase()}${MARKETPLACE_PATH}`,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(async (config) => {
    // Resolve on every request so the same build works locally and behind
    // the production same-origin proxy.
    config.baseURL = `${getPythonApiBase()}${MARKETPLACE_PATH}`;

    const token = getCookie('auth_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return config;
    }

    // Session-based users (Telegram auth) go through Django's session
    // authentication, which requires a CSRF token for unsafe methods.
    const method = (config.method ?? 'get').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
        const csrfToken = await ensureCsrfToken();
        if (csrfToken) {
            config.headers['X-CSRFToken'] = csrfToken;
        }
    }

    return config;
});

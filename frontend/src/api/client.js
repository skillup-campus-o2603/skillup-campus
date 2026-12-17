const API_BASE_URL = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

export class ApiError extends Error {
    constructor(message, status = 0, payload = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.payload = payload;
    }
}

/** Resuelve rutas del backend (por ejemplo, imágenes servidas desde /uploads). */
export function resolveApiUrl(resourcePath) {
    if (!resourcePath) return '';
    if (/^https?:\/\//i.test(resourcePath)) return resourcePath;

    const normalizedPath = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;
    return `${API_BASE_URL}${normalizedPath}`;
}

export async function apiRequest(path, { method = 'GET', body, token, headers = {}, signal } = {}) {
    // En producción no se debe intentar llamar a /api en el dominio de Vercel.
    // La URL pública de Render se configura mediante VITE_API_URL en Vercel.
    if (import.meta.env.PROD && !API_BASE_URL) {
        throw new ApiError('Falta configurar VITE_API_URL en el entorno de despliegue de SkillUp.');
    }

    const requestHeaders = {
        Accept: 'application/json',
        ...headers,
    };

    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

    // El navegador debe establecer automáticamente el boundary de multipart/form-data.
    if (body !== undefined && !isFormData) {
        requestHeaders['Content-Type'] = 'application/json';
    }

    if (token) {
        requestHeaders.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers: requestHeaders,
            body: body === undefined ? undefined : (isFormData ? body : JSON.stringify(body)),
            signal,
        });
    } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw new ApiError('No se pudo conectar con SkillUp. Revisá tu conexión e intentá nuevamente. Si el problema continúa, avisá al equipo.');
    }

    const contentType = response.headers.get('content-type') || '';
    let payload = null;

    if (contentType.includes('application/json')) {
        try {
            payload = await response.json();
        } catch {
            throw new ApiError('El servidor devolvió una respuesta JSON inválida.', response.status);
        }
    } else {
        const text = await response.text();
        payload = text ? { message: text } : null;
    }

    // Un 401 normalmente invalida el JWT y AuthProvider debe cerrar esa sesión.
    // Excepción: al cambiar la contraseña, el backend también responde 401 cuando
    // la contraseña actual es incorrecta. En ese caso la sesión sigue siendo válida.
    const isWrongCurrentPassword =
        path.split('?')[0] === '/api/profile'
        && String(method).toUpperCase() === 'PUT'
        && /la contraseña actual es incorrecta/i.test(String(payload?.message || ''));
    
    if (token && response.status === 401 && !isWrongCurrentPassword && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('skillup:session-expired', { detail: { token } }));
    }

    if (!response.ok || payload?.success === false) {
        throw new ApiError(
            payload?.message || `La solicitud falló (HTTP ${response.status}).`,
            response.status,
            payload,
        );
    }

    return payload;
}

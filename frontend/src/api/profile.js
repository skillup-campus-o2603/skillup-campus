import { apiRequest } from './client.js';

/** Obtiene los datos del perfil asociado al JWT actual. */
export async function getProfileRequest(token, { signal } = {}) {
    const response = await apiRequest('/api/profile', { token, signal });
    return response?.data || null;
}

/** Actualiza datos personales y/o imagen mediante multipart/form-data. */
export async function updateProfileRequest(formData, token) {
    const response = await apiRequest('/api/profile', {
        method: 'PUT',
        body: formData,
        token,
    });
    return response?.data || null;
}

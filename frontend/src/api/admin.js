import { apiRequest } from './client.js';

function readList(response) {
    return Array.isArray(response?.data) ? response.data : [];
}

export async function getAdminUsers(token, { signal } = {}) {
    return readList(await apiRequest('/api/admin/users', { token, signal }));
}

export async function getAdminStudents(token, { signal } = {}) {
    return readList(await apiRequest('/api/admin/students', { token, signal }));
}

export async function getAdminTeachers(token, { signal } = {}) {
    return readList(await apiRequest('/api/admin/teachers', { token, signal }));
}

export async function createTeacher(payload, token) {
    return apiRequest('/api/admin/teachers', { method: 'POST', body: payload, token });
}

export async function updateTeacher(id, payload, token) {
    return apiRequest(`/api/admin/teachers/${encodeURIComponent(id)}`, {
        method: 'PUT', body: payload, token,
    });
}

export async function deleteTeacher(id, token) {
    return apiRequest(`/api/admin/teachers/${encodeURIComponent(id)}`, {
        method: 'DELETE', token,
    });
}

export async function getAdministrators(token, { signal } = {}) {
    return readList(await apiRequest('/api/admin/administrators', { token, signal }));
}

export async function createAdministrator(payload, token) {
    return apiRequest('/api/admin/administrators', { method: 'POST', body: payload, token });
}

export async function updateAdministrator(id, payload, token) {
    return apiRequest(`/api/admin/administrators/${encodeURIComponent(id)}`, {
        method: 'PUT', body: payload, token,
    });
}

export async function deleteAdministrator(id, token) {
    return apiRequest(`/api/admin/administrators/${encodeURIComponent(id)}`, {
        method: 'DELETE', token,
    });
}

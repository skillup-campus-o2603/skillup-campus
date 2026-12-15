import { apiRequest } from './client.js';

function readList(response) {
    return Array.isArray(response?.data) ? response.data : [];
}

export async function getCourseModules(courseId, token, { signal } = {}) {
    const response = await apiRequest(`/api/courses/${encodeURIComponent(courseId)}/modules`, { token, signal });
    return readList(response);
}

export function createCourseModule(courseId, payload, token) {
    return apiRequest(`/api/courses/${encodeURIComponent(courseId)}/modules`, {
        method: 'POST', body: payload, token,
    });
}

export function updateCourseModule(moduleId, payload, token) {
    return apiRequest(`/api/modules/${encodeURIComponent(moduleId)}`, {
        method: 'PUT', body: payload, token,
    });
}

export function deleteCourseModule(moduleId, token) {
    return apiRequest(`/api/modules/${encodeURIComponent(moduleId)}`, {
        method: 'DELETE', token,
    });
}

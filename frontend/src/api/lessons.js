import { apiRequest } from './client.js';

function readList(response) {
    return Array.isArray(response?.data) ? response.data : [];
}

export async function getModuleLessons(moduleId, token, { signal } = {}) {
    const response = await apiRequest(`/api/modules/${encodeURIComponent(moduleId)}/lessons`, { token, signal });
    return readList(response);
}

/** Registra la finalización de una lección para el estudiante autenticado. */
export function markLessonComplete(lessonId, token) {
    return apiRequest(`/api/lessons/${encodeURIComponent(lessonId)}/complete`, {
        method: 'POST',
        token,
    });
}

export function createModuleLesson(moduleId, payload, token) {
    return apiRequest(`/api/modules/${encodeURIComponent(moduleId)}/lessons`, {
        method: 'POST', body: payload, token,
    });
}

export function updateLesson(lessonId, payload, token) {
    return apiRequest(`/api/lessons/${encodeURIComponent(lessonId)}`, {
        method: 'PUT', body: payload, token,
    });
}

export function deleteLesson(lessonId, token) {
    return apiRequest(`/api/lessons/${encodeURIComponent(lessonId)}`, {
        method: 'DELETE', token,
    });
}

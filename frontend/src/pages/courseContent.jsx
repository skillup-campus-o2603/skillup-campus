import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getCourseById } from '../api/courses.js';
import { createCourseModule, deleteCourseModule, getCourseModules, updateCourseModule } from '../api/modules.js';
import { createModuleLesson, deleteLesson, getModuleLessons, updateLesson } from '../api/lessons.js';
import { useAuth } from '../context/AuthContext.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';

const EMPTY_MODULE = { title: '', description: '', position: '1' };
const EMPTY_LESSON = { title: '', content: '', media_url: '', duration_minutes: '', position: '1' };

function normalizeModule(response) {
    return response?.data || response;
}

function normalizeLesson(response) {
    return response?.data || response;
}

export default function CourseContent() {
    const { courseId } = useParams();
    const { token, user } = useAuth();
    const canManage = ['Administrator', 'Teacher'].includes(user?.role);

    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [pageError, setPageError] = useState('');
    const [retry, setRetry] = useState(0);
    const [openModuleId, setOpenModuleId] = useState(null);
    const [lessonsByModule, setLessonsByModule] = useState({});
    const [loadingLessonsId, setLoadingLessonsId] = useState(null);
    const [lessonErrors, setLessonErrors] = useState({});
    const [moduleEditor, setModuleEditor] = useState(null);
    const [lessonEditor, setLessonEditor] = useState(null);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const loadPage = useCallback(async (signal) => {
        setIsLoading(true);
        setPageError('');
        setFeedback(null);
        try {
            const [courseData, moduleData] = await Promise.all([
                getCourseById(courseId, { signal, token }),
                getCourseModules(courseId, token, { signal }),
            ]);
            if (signal.aborted) return;
            setCourse(courseData);
            setModules(moduleData);
            setLessonsByModule({});
            setLessonErrors({});
            setOpenModuleId(null);
            setModuleEditor(null);
            setLessonEditor(null);
        } catch (error) {
            if (error.name !== 'AbortError') setPageError(getFriendlyApiMessage(error, 'courseContent'));
        } finally {
            if (!signal.aborted) setIsLoading(false);
        }
    }, [courseId, token]);

    useEffect(() => {
        const controller = new AbortController();
        loadPage(controller.signal);
        return () => controller.abort();
    }, [loadPage, retry]);

    async function toggleModule(module) {
        if (openModuleId === module.id) {
            setOpenModuleId(null);
            setLessonEditor(null);
            return;
        }

        setOpenModuleId(module.id);
        setLessonEditor(null);
        if (Object.prototype.hasOwnProperty.call(lessonsByModule, module.id)) return;

        setLoadingLessonsId(module.id);
        setLessonErrors((current) => ({ ...current, [module.id]: '' }));
        try {
            const lessons = await getModuleLessons(module.id, token);
            setLessonsByModule((current) => ({ ...current, [module.id]: lessons }));
        } catch (error) {
            setLessonErrors((current) => ({ ...current, [module.id]: getFriendlyApiMessage(error, 'courseContent') }));
        } finally {
            setLoadingLessonsId(null);
        }
    }

    function startCreateModule() {
        setModuleEditor({ mode: 'create', id: null, values: { ...EMPTY_MODULE, position: String(Math.max(0, ...modules.map((item) => Number(item.position) || 0)) + 1) } });
        setFeedback(null);
    }

    function startEditModule(module) {
        setModuleEditor({
            mode: 'edit',
            id: module.id,
            values: { title: module.title || '', description: module.description || '', position: String(module.position || 1) },
        });
        setFeedback(null);
    }

    async function saveModule(event) {
        event.preventDefault();
        if (!moduleEditor || saving) return;
        const values = moduleEditor.values;
        const position = Number(values.position);
        if (!values.title.trim() || !Number.isSafeInteger(position) || position <= 0) {
            setFeedback({ type: 'error', message: 'Ingresá un título y una posición entera mayor que cero.' });
            return;
        }

        const payload = {
            title: values.title.trim(),
            description: values.description.trim() || null,
            position,
        };

        setSaving(true);
        setFeedback(null);
        try {
            const response = moduleEditor.mode === 'create'
                ? await createCourseModule(courseId, payload, token)
                : await updateCourseModule(moduleEditor.id, payload, token);
            const savedModule = normalizeModule(response);
            if (moduleEditor.mode === 'create') {
                setModules((current) => [...current, savedModule].sort((a, b) => Number(a.position) - Number(b.position)));
                setFeedback({ type: 'success', message: 'Módulo creado correctamente.' });
            } else {
                setModules((current) => current.map((item) => item.id === moduleEditor.id ? savedModule : item).sort((a, b) => Number(a.position) - Number(b.position)));
                setFeedback({ type: 'success', message: 'Módulo actualizado correctamente.' });
            }
            setModuleEditor(null);
        } catch (error) {
            setFeedback({ type: 'error', message: getFriendlyApiMessage(error, 'moduleSave') });
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteModule(module) {
        if (!window.confirm(`¿Seguro que querés eliminar el módulo “${module.title}”? Solo se puede eliminar si no tiene lecciones asociadas.`)) return;
        setSaving(true);
        setFeedback(null);
        try {
            await deleteCourseModule(module.id, token);
            setModules((current) => current.filter((item) => item.id !== module.id));
            setLessonsByModule((current) => { const next = { ...current }; delete next[module.id]; return next; });
            if (openModuleId === module.id) setOpenModuleId(null);
            setFeedback({ type: 'success', message: 'Módulo eliminado correctamente.' });
        } catch (error) {
            setFeedback({ type: 'error', message: getFriendlyApiMessage(error, 'moduleDelete') });
        } finally {
            setSaving(false);
        }
    }

    function startCreateLesson(moduleId) {
        const currentLessons = lessonsByModule[moduleId] || [];
        setLessonEditor({ mode: 'create', moduleId, id: null, values: { ...EMPTY_LESSON, position: String(Math.max(0, ...currentLessons.map((item) => Number(item.position) || 0)) + 1) } });
        setFeedback(null);
    }

    function startEditLesson(moduleId, lesson) {
        setLessonEditor({
            mode: 'edit',
            moduleId,
            id: lesson.id,
            values: {
                title: lesson.title || '',
                content: lesson.content || '',
                media_url: lesson.media_url || '',
                duration_minutes: lesson.duration_minutes == null ? '' : String(lesson.duration_minutes),
                position: String(lesson.position || 1),
            },
        });
        setFeedback(null);
    }

    async function saveLesson(event) {
        event.preventDefault();
        if (!lessonEditor || saving) return;
        const values = lessonEditor.values;
        const position = Number(values.position);
        const duration = values.duration_minutes.trim() === '' ? null : Number(values.duration_minutes);
        if (!values.title.trim() || !values.content.trim()) {
            setFeedback({ type: 'error', message: 'Completá el título y el contenido de la lección.' });
            return;
        }
        if (!Number.isSafeInteger(position) || position <= 0) {
            setFeedback({ type: 'error', message: 'La posición debe ser un número entero mayor que cero.' });
            return;
        }
        if (duration !== null && (!Number.isSafeInteger(duration) || duration <= 0)) {
            setFeedback({ type: 'error', message: 'La duración debe ser un número entero mayor que cero o quedar vacía.' });
            return;
        }
        if (values.media_url.trim() && !/^https?:\/\/\S+$/i.test(values.media_url.trim())) {
            setFeedback({ type: 'error', message: 'El enlace del material debe comenzar con http:// o https://.' });
            return;
        }

        const payload = {
            title: values.title.trim(),
            content: values.content.trim(),
            media_url: values.media_url.trim() || null,
            duration_minutes: duration,
            position,
        };

        setSaving(true);
        setFeedback(null);
        try {
            const response = lessonEditor.mode === 'create'
                ? await createModuleLesson(lessonEditor.moduleId, payload, token)
                : await updateLesson(lessonEditor.id, payload, token);
            const savedLesson = normalizeLesson(response);
            setLessonsByModule((current) => {
                const currentLessons = current[lessonEditor.moduleId] || [];
                const updatedLessons = lessonEditor.mode === 'create'
                    ? [...currentLessons, savedLesson]
                    : currentLessons.map((item) => item.id === lessonEditor.id ? savedLesson : item);
                return {
                    ...current,
                    [lessonEditor.moduleId]: updatedLessons.sort((a, b) => Number(a.position) - Number(b.position)),
                };
            });
            setFeedback({ type: 'success', message: lessonEditor.mode === 'create' ? 'Lección creada correctamente.' : 'Lección actualizada correctamente.' });
            setLessonEditor(null);
        } catch (error) {
            setFeedback({ type: 'error', message: getFriendlyApiMessage(error, 'lessonSave') });
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteLesson(moduleId, lesson) {
        if (!window.confirm(`¿Seguro que querés eliminar la lección “${lesson.title}”? Esta acción no se puede deshacer.`)) return;
        setSaving(true);
        setFeedback(null);
        try {
            await deleteLesson(lesson.id, token);
            setLessonsByModule((current) => ({
                ...current,
                [moduleId]: (current[moduleId] || []).filter((item) => item.id !== lesson.id),
            }));
            setFeedback({ type: 'success', message: 'Lección eliminada correctamente.' });
        } catch (error) {
            setFeedback({ type: 'error', message: getFriendlyApiMessage(error, 'lessonDelete') });
        } finally {
            setSaving(false);
        }
    }

    function updateModuleDraft(name, value) {
        setModuleEditor((current) => ({ ...current, values: { ...current.values, [name]: value } }));
    }

    function updateLessonDraft(name, value) {
        setLessonEditor((current) => ({ ...current, values: { ...current.values, [name]: value } }));
    }

    if (isLoading) {
        return <section className="container page-section"><div className="loading-state"><LoadingSpinner label="Cargando contenido del curso" /> Cargando contenido del curso…</div></section>;
    }

    if (pageError) {
        return (
            <section className="container page-section">
                <div className="api-state"><FeedbackMessage type="error" title="No pudimos acceder al contenido del curso">{pageError}</FeedbackMessage><button className="button button-outline" type="button" onClick={() => setRetry((value) => value + 1)}>Reintentar</button><Link className="button button-primary" to="/courses">Volver al catálogo</Link></div>
            </section>
        );
    }

    return (
        <section className="container page-section course-content-page" style={{ paddingTop: "0.1rem" }}>
            <Link
                className="back-link"
                to={
                    user?.role === 'Student' ? '/dashboard'
                        : user?.role === 'Teacher' ? '/controlPanel'
                            : user?.role === 'Administrator' ? `/editCourse/${courseId}` : `/courses/${courseId}`
                }
            >
                ← Volver
            </Link>
            <AdminSectionNav />
            <header className="page-heading">
                <span style={{ fontSize: "1rem" }} className="eyebrow">Contenido del curso</span>
                <h1 style={{ fontSize: "3rem", fontWeight: "900", color: "var(--secondary-500)" }}>{course?.title || 'Curso'}</h1>
                <p style={{ color: "var(--primary-500)", marginBottom: "0.5rem" }}>{course?.description || 'Explorá los módulos y las lecciones de este curso.'}</p>
                <span className="content-access-label">{canManage ? (user?.role === 'Teacher' ? 'Gestión de contenido docente' : 'Gestión de contenido') : 'Contenido de aprendizaje'}</span>
            </header>

            {feedback && <FeedbackMessage type={feedback.type} title={feedback.type === 'error' ? 'No se pudo completar la operación' : undefined}>{feedback.message}</FeedbackMessage>}

            {canManage && (
                <div className="content-toolbar">
                    <div><strong>{modules.length}</strong><span> {modules.length === 1 ? 'módulo' : 'módulos'}</span></div>
                    <button className="button button-secondary button-big" type="button" onClick={startCreateModule}>Agregar módulo</button>
                </div>
            )}

            {moduleEditor && (
                <form className="content-editor-card" onSubmit={saveModule}>
                    <div className="content-editor-heading">
                        <h2>{moduleEditor.mode === 'create' ? 'Nuevo módulo' : 'Editar módulo'}</h2>
                        <button style={{ color: "var(--secondary-500)", cursor: " pointer" }} className="text-button" type="button" onClick={() => setModuleEditor(null)}>Cancelar</button>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field admin-field-full"><label htmlFor="module-title">Título *</label><input id="module-title" value={moduleEditor.values.title} onChange={(event) => updateModuleDraft('title', event.target.value)} maxLength={150} required /></div>
                        <div className="admin-field admin-field-full"><label htmlFor="module-description">Descripción</label><textarea id="module-description" rows={3} value={moduleEditor.values.description} onChange={(event) => updateModuleDraft('description', event.target.value)} /></div>
                        <div className="admin-field"><label htmlFor="module-position">Posición *</label><input id="module-position" type="number" min="1" step="1" value={moduleEditor.values.position} onChange={(event) => updateModuleDraft('position', event.target.value)} required /></div>
                    </div>
                    <button className="button button-secondary button-big" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar módulo'}</button>
                </form>
            )}

            {modules.length === 0 && !moduleEditor && (
                <div className="api-state content-empty-state"><h2>{canManage ? 'Este curso todavía no tiene módulos.' : 'Todavía no hay módulos disponibles.'}</h2><p>{canManage ? 'Agregá el primer módulo para comenzar a organizar el contenido.' : 'El contenido estará disponible cuando se publiquen los módulos del curso.'}</p>{canManage && <button className="button button-secondary button-big" type="button" onClick={startCreateModule}>Crear primer módulo</button>}</div>
            )}

            {modules.length > 0 && (
                <div className="course-module-list">
                    {modules.map((module) => {
                        const isOpen = openModuleId === module.id;
                        const lessons = lessonsByModule[module.id] || [];
                        return (
                            <article className={`course-module-card ${isOpen ? 'is-open' : ''}`} key={module.id}>
                                <div className="course-module-heading">
                                    <button className="course-module-toggle" type="button" onClick={() => toggleModule(module)} aria-expanded={isOpen}>
                                        <span className="course-module-position">{module.position}</span>
                                        <span className="course-module-title"><strong>{module.title}</strong><small>{module.description || 'Módulo del curso'}</small></span>
                                        <span className="course-module-chevron" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                                    </button>
                                    {canManage &&
                                        <div className="course-module-actions">
                                            <button className="button button-outline-secondary button-small" type="button" onClick={() => startEditModule(module)}>Editar</button>
                                            <button
                                                className="button button-danger button-danger-ghost button-small"
                                                type="button"
                                                onClick={() => handleDeleteModule(module)}
                                                disabled={saving}
                                            >
                                                Eliminar
                                            </button>
                                        </div>}
                                </div>

                                {isOpen && (
                                    <div className="course-module-body">
                                        {loadingLessonsId === module.id && <div className="loading-state"><LoadingSpinner label="Cargando lecciones" /> Cargando lecciones…</div>}
                                        {lessonErrors[module.id] && <FeedbackMessage type="error">{lessonErrors[module.id]}</FeedbackMessage>}

                                        {!lessonErrors[module.id] && loadingLessonsId !== module.id && lessons.length === 0 && <p className="content-lessons-empty">{canManage ? 'Este módulo todavía no tiene lecciones.' : 'Todavía no hay lecciones disponibles en este módulo.'}</p>}

                                        {!lessonErrors[module.id] && lessons.length > 0 && (
                                            <ol className="course-lesson-list">
                                                {lessons.map((lesson) => (
                                                    <li className="course-lesson-item" key={lesson.id}>
                                                        <div className="course-lesson-main">
                                                            <span className="course-lesson-position">{lesson.position}</span>
                                                            <div>
                                                                <strong>{lesson.title}</strong>
                                                                <p>{lesson.content}</p>{lesson.duration_minutes && <small>{lesson.duration_minutes} minutos</small>}{lesson.media_url &&
                                                                    <a style={{ color: "var(--secondary-500)" }} className="text-button" href={lesson.media_url} target="_blank" rel="noreferrer">Abrir material ↗</a>}
                                                            </div>
                                                        </div>
                                                        {canManage && <div className="course-lesson-actions"><button className="button button-outline-secondary button-small" type="button" onClick={() => startEditLesson(module.id, lesson)}>Editar</button><button className="button button-danger button-small" type="button" onClick={() => handleDeleteLesson(module.id, lesson)} disabled={saving} style={{ background: "transparent" }}>Eliminar</button></div>}
                                                    </li>
                                                ))}
                                            </ol>
                                        )}

                                        {canManage && !lessonEditor && <button className="button button-secondary button-big" type="button" onClick={() => startCreateLesson(module.id)}>Agregar lección</button>}
                                        {canManage && lessonEditor?.moduleId === module.id && (
                                            <form className="content-editor-card content-editor-card-nested" onSubmit={saveLesson}>
                                                <div className="content-editor-heading">
                                                    <h3>{lessonEditor.mode === 'create' ? 'Nueva lección' : 'Editar lección'}</h3>
                                                    <button style={{ color: "var(--secondary-500)", cursor: " pointer" }} className="text-button" type="button" onClick={() => setLessonEditor(null)}>Cancelar</button>
                                                </div>
                                                <div className="admin-form-grid">
                                                    <div className="admin-field admin-field-full">
                                                        <label htmlFor={`lesson-title-${module.id}`}>Título *</label>
                                                        <input id={`lesson-title-${module.id}`} value={lessonEditor.values.title} onChange={(event) => updateLessonDraft('title', event.target.value)} maxLength={150} required />
                                                    </div>
                                                    <div className="admin-field admin-field-full">
                                                        <label htmlFor={`lesson-content-${module.id}`}>Contenido *</label>
                                                        <textarea id={`lesson-content-${module.id}`} rows={5} value={lessonEditor.values.content} onChange={(event) => updateLessonDraft('content', event.target.value)} required />
                                                    </div>
                                                    <div className="admin-field">
                                                        <label htmlFor={`lesson-duration-${module.id}`}>Duración (minutos)</label>
                                                        <input id={`lesson-duration-${module.id}`} type="number" min="1" step="1" value={lessonEditor.values.duration_minutes} onChange={(event) => updateLessonDraft('duration_minutes', event.target.value)} placeholder="Opcional" />
                                                    </div>
                                                    <div className="admin-field">
                                                        <label htmlFor={`lesson-position-${module.id}`}>Posición *</label>
                                                        <input id={`lesson-position-${module.id}`} type="number" min="1" step="1" value={lessonEditor.values.position} onChange={(event) => updateLessonDraft('position', event.target.value)} required />
                                                    </div>
                                                    <div className="admin-field admin-field-full">
                                                        <label htmlFor={`lesson-media-${module.id}`}>URL del material (opcional)</label>
                                                        <input id={`lesson-media-${module.id}`} type="url" value={lessonEditor.values.media_url} onChange={(event) => updateLessonDraft('media_url', event.target.value)} placeholder="https://…" />
                                                    </div>
                                                </div>
                                                <button className="button button-secondary button-big" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar lección'}</button>
                                            </form>
                                        )}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
            <div style={{ textAlign: "right", marginTop: "1rem" }}>
                <Link className="button button-primary button-big" to="/controlPanelAdmin">Finalizar carga</Link>
            </div>
        </section>
    );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getCourseById } from '../api/courses.js';
import { getCourseModules } from '../api/modules.js';
import { getModuleLessons, markLessonComplete } from '../api/lessons.js';
import { useAuth } from '../context/AuthContext.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';
import { getCourseTitle } from '../content/marketingCopy.js';
import medalImage from '../assets/illustrations/course-completed-medal.svg';
import certificateIcon from '../assets/icons/navigation/icono_certificacion.svg';
import certificatePreview from '../assets/certificates/certificate-preview-sample.svg';
import certificatePdf from '../assets/certificates/Certificado_de_curso_Skillup.pdf';

function sortByPosition(items = []) {
    return [...items].sort((a, b) => Number(a.position || 0) - Number(b.position || 0));
}

function getLessonNumber(module, lesson) {
    return `${module.position || 1}.${lesson.position || 1}`;
}

function formatLessonDuration(value) {
    const minutes = Number(value);
    if (!Number.isFinite(minutes) || minutes <= 0) return '';
    return `${minutes} min`;
}

function resolveLessonMedia(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;

    try {
        const url = new URL(rawUrl);
        if (!['http:', 'https:'].includes(url.protocol)) return null;
        const host = url.hostname.replace(/^www\./, '').toLowerCase();

        if (host === 'youtu.be') {
            const videoId = url.pathname.split('/').filter(Boolean)[0];
            return videoId ? { type: 'embed', src: `https://www.youtube-nocookie.com/embed/${videoId}` } : { type: 'link', href: rawUrl };
        }

        if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
            const parts = url.pathname.split('/').filter(Boolean);
            const videoId = url.searchParams.get('v')
                || (parts[0] === 'embed' || parts[0] === 'shorts' ? parts[1] : null);
            return videoId ? { type: 'embed', src: `https://www.youtube-nocookie.com/embed/${videoId}` } : { type: 'link', href: rawUrl };
        }

        if (host.endsWith('vimeo.com')) {
            const videoId = url.pathname.split('/').filter(Boolean).find((part) => /^\d+$/.test(part));
            return videoId ? { type: 'embed', src: `https://player.vimeo.com/video/${videoId}` } : { type: 'link', href: rawUrl };
        }

        if (/\.(mp4|webm|ogg)(?:$|\?)/i.test(`${url.pathname}${url.search}`)) {
            return { type: 'video', src: rawUrl };
        }

        return { type: 'link', href: rawUrl };
    } catch {
        return { type: 'link', href: rawUrl };
    }
}

function LessonText({ content }) {
    const paragraphs = String(content || '').split(/\n\s*\n/).map((value) => value.trim()).filter(Boolean);

    if (!paragraphs.length) {
        return <p className="learning-player-empty-copy">Esta lección todavía no tiene texto complementario.</p>;
    }

    return (
        <div className="learning-player-lesson-copy">
            {paragraphs.map((paragraph, index) => (
                <p key={`${index}-${paragraph.slice(0, 20)}`}>{paragraph}</p>
            ))}
        </div>
    );
}

function MediaPanel({ lesson }) {
    const media = resolveLessonMedia(lesson?.media_url);

    if (!media) {
        return (
            <div className="learning-player-media-empty">
                <span className="learning-player-media-symbol" aria-hidden="true">▶</span>
                <strong>Material de lectura</strong>
                <span>Revisá el contenido de esta lección para continuar.</span>
            </div>
        );
    }

    if (media.type === 'video') {
        return (
            <video className="learning-player-video" controls preload="metadata">
                <source src={media.src} />
                Tu navegador no puede reproducir este video.
            </video>
        );
    }

    if (media.type === 'embed') {
        return (
            <iframe
                className="learning-player-iframe"
                src={media.src}
                title={`Video de la lección ${lesson.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
            />
        );
    }

    return (
        <div className="learning-player-media-empty">
            <span className="learning-player-media-symbol" aria-hidden="true">↗</span>
            <strong>Material externo</strong>
            <span>Esta lección incluye un recurso alojado fuera de SkillUp.</span>
            <a className="button button-outline" href={media.href} target="_blank" rel="noopener noreferrer">Abrir material</a>
        </div>
    );
}

export default function StartCourse() {
    const { courseId } = useParams();
    const { token } = useAuth();
    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [lessons, setLessons] = useState([]);
    const [currentLessonId, setCurrentLessonId] = useState(null);
    const [expandedModules, setExpandedModules] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [completing, setCompleting] = useState(false);
    const [showCompletionModal, setShowCompletionModal] = useState(false);
    const [showCertificateModal, setShowCertificateModal] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function loadCourseLearning() {
            setLoading(true);
            setLoadError('');
            setFeedback(null);
            setShowCompletionModal(false);
            setShowCertificateModal(false);

            try {
                const [courseData, courseModules] = await Promise.all([
                    getCourseById(courseId, { signal: controller.signal, token }),
                    getCourseModules(courseId, token, { signal: controller.signal }),
                ]);

                const orderedModules = sortByPosition(courseModules);
                const lessonsByModule = await Promise.all(
                    orderedModules.map(async (module) => ({
                        ...module,
                        lessons: sortByPosition(await getModuleLessons(module.id, token, { signal: controller.signal })),
                    })),
                );

                if (!active || controller.signal.aborted) return;

                const sequence = lessonsByModule.flatMap((module) => module.lessons.map((lesson) => ({
                    ...lesson,
                    completed: Boolean(lesson.completed),
                    moduleId: module.id,
                    moduleTitle: module.title,
                    modulePosition: module.position,
                })));

                setCourse(courseData);
                setModules(lessonsByModule);
                setLessons(sequence);

                if (sequence.length) {
                    const firstPendingIndex = sequence.findIndex((lesson) => !lesson.completed);
                    const startIndex = firstPendingIndex === -1 ? sequence.length - 1 : firstPendingIndex;
                    setCurrentLessonId(sequence[startIndex].id);
                    setExpandedModules([sequence[startIndex].moduleId]);
                    if (firstPendingIndex === -1) setShowCompletionModal(true);
                } else {
                    setCurrentLessonId(null);
                    setExpandedModules(lessonsByModule.length ? [lessonsByModule[0].id] : []);
                }
            } catch (requestError) {
                if (active && requestError.name !== 'AbortError') {
                    setLoadError(getFriendlyApiMessage(requestError, 'courseContent'));
                }
            } finally {
                if (active && !controller.signal.aborted) setLoading(false);
            }
        }

        if (token && courseId) loadCourseLearning();
        else {
            setLoadError('Iniciá sesión con una cuenta de estudiante inscripta para acceder a este curso.');
            setLoading(false);
        }

        return () => {
            active = false;
            controller.abort();
        };
    }, [courseId, token]);

    useEffect(() => {
        if (!showCompletionModal && !showCertificateModal) return undefined;

        function handleEscape(event) {
            if (event.key !== 'Escape') return;
            if (showCertificateModal) setShowCertificateModal(false);
            else setShowCompletionModal(false);
        }

        window.addEventListener('keydown', handleEscape);
        return () => window.removeEventListener('keydown', handleEscape);
    }, [showCompletionModal, showCertificateModal]);

    const currentIndex = lessons.findIndex((lesson) => String(lesson.id) === String(currentLessonId));
    const currentLesson = currentIndex >= 0 ? lessons[currentIndex] : null;
    const allLessonsCompleted = lessons.length > 0 && lessons.every((lesson) => lesson.completed);
    const completedCount = lessons.filter((lesson) => lesson.completed).length;
    const progress = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0;
    const courseName = getCourseTitle(course || {});

    const isUxUiCourse = useMemo(() => {
        const text = `${course?.title || ''} ${course?.category?.name || ''}`.toLowerCase();
        return text.includes('ux/ui') || text.includes('uxui') || text.includes('diseño ux') || text.includes('diseño UX/UI') || text.includes('diseño');
    }, [course?.title, course?.category?.name]);

    function toggleModule(moduleId) {
        setExpandedModules((current) => current.includes(moduleId)
            ? current.filter((id) => id !== moduleId)
            : [...current, moduleId]);
    }

    function selectLesson(lesson) {
        const lessonIndex = lessons.findIndex((item) => String(item.id) === String(lesson.id));
        const firstPendingIndex = lessons.findIndex((item) => !item.completed);
        const isUnlocked = lesson.completed || lessonIndex === firstPendingIndex;

        if (!isUnlocked) {
            setFeedback({ type: 'info', message: 'Completá las lecciones anteriores para desbloquear este contenido.' });
            return;
        }

        setCurrentLessonId(lesson.id);
        setExpandedModules((current) => current.includes(lesson.moduleId) ? current : [...current, lesson.moduleId]);
        setFeedback(null);
    }

    async function handleNextLesson() {
        if (!currentLesson || completing || allLessonsCompleted) return;

        setCompleting(true);
        setFeedback(null);

        try {
            let completedAt = currentLesson.completed_at;
            if (!currentLesson.completed) {
                const response = await markLessonComplete(currentLesson.id, token);
                completedAt = response?.data?.completed_at || new Date().toISOString();
            }

            const updatedLessons = lessons.map((lesson) => String(lesson.id) === String(currentLesson.id)
                ? { ...lesson, completed: true, completed_at: completedAt || new Date().toISOString() }
                : lesson);
            setLessons(updatedLessons);

            if (updatedLessons.every((lesson) => lesson.completed)) {
                setCurrentLessonId(currentLesson.id);
                setShowCompletionModal(true);
                return;
            }

            const nextPendingIndex = updatedLessons.findIndex((lesson, index) => index > currentIndex && !lesson.completed);
            const fallbackPendingIndex = updatedLessons.findIndex((lesson) => !lesson.completed);
            const nextIndex = nextPendingIndex >= 0 ? nextPendingIndex : fallbackPendingIndex;

            if (nextIndex >= 0) {
                const nextLesson = updatedLessons[nextIndex];
                setCurrentLessonId(nextLesson.id);
                setExpandedModules((current) => current.includes(nextLesson.moduleId) ? current : [...current, nextLesson.moduleId]);
            }
        } catch (requestError) {
            setFeedback({ type: 'error', message: getFriendlyApiMessage(requestError, 'lessonComplete') });
        } finally {
            setCompleting(false);
        }
    }

    if (loading) {
        return (
            <section className="container page-section">
                <div className="loading-state"><LoadingSpinner label="Cargando tu curso" /> Preparando tu espacio de aprendizaje…</div>
            </section>
        );
    }

    if (loadError) {
        return (
            <section className="container page-section">
                <div className="api-state">
                    <FeedbackMessage type="error" title="No pudimos abrir este curso">{loadError}</FeedbackMessage>
                    <Link className="button button-outline" to="/dashboard">Volver a mi aprendizaje</Link>
                </div>
            </section>
        );
    }

    if (!course) return null;

    return (
        <section className="learning-player-page">
            <div className="learning-player-container">
                {/* <div className="learning-player-topbar">
                    <Link className="learning-player-back-link" to="/dashboard">← Volver a mi aprendizaje</Link>
                    <div className="learning-player-topbar-progress" aria-label={`${progress}% completado`}>
                        <span>{completedCount} de {lessons.length} lecciones</span>
                        <div className="learning-player-progress-track"><span style={{ width: `${progress}%` }} /></div>
                        <strong>{progress}%</strong>
                    </div>
                </div> */}

                {feedback && <div className="learning-player-feedback"><FeedbackMessage type={feedback.type} title={feedback.type === 'error' ? 'No pudimos avanzar' : undefined}>{feedback.message}</FeedbackMessage></div>}

                {lessons.length === 0 ? (
                    <section className="learning-player-empty-state">
                        <span className="learning-player-empty-icon" aria-hidden="true">✦</span>
                        <span className="eyebrow">TU PRÓXIMO PASO</span>
                        <h1>Estamos preparando las lecciones</h1>
                        <p>El contenido de <strong>{courseName}</strong> todavía no está disponible. Volvé a tu panel para revisar tus otros cursos.</p>
                        <Link className="button button-primary" to="/dashboard">Volver a mi aprendizaje</Link>
                    </section>
                ) : (
                    <div className="learning-player-layout">
                        <main className="learning-player-main">
                            <section className="learning-player-media-card" aria-label="Reproductor y navegación de la lección">
                                <div className="learning-player-media-frame">
                                    <MediaPanel lesson={currentLesson} />
                                    <span className="learning-player-media-badge">Módulo {currentLesson?.modulePosition} · Lección {currentLesson?.position}</span>
                                </div>
                                <div className="learning-player-controls">
                                    <Link className="button button-outline" to="/dashboard">Volver atrás</Link>
                                    <button className="button button-primary" type="button" onClick={handleNextLesson} disabled={completing || allLessonsCompleted}>
                                        {completing ? <><LoadingSpinner label="Guardando progreso" /> Guardando…</> : allLessonsCompleted ? 'Finalizado' : currentIndex === lessons.length - 1 ? 'Finalizar curso' : currentLesson?.completed ? 'Siguiente' : 'Siguiente lección'}
                                    </button>
                                </div>
                            </section>

                            <section className="learning-player-lesson-detail" aria-live="polite">
                                <span className="eyebrow">MÓDULO {currentLesson?.modulePosition} · LECCIÓN {currentLesson?.position}</span>
                                <h1>{currentLesson ? `${getLessonNumber({ position: currentLesson.modulePosition }, currentLesson)}: ${currentLesson.title}` : courseName}</h1>
                                <p className="learning-player-module-subtitle">{currentLesson?.moduleTitle}</p>
                                <LessonText content={currentLesson?.content} />
                                {currentLesson?.completed && <span className="learning-player-completed-label">✓ Lección completada</span>}
                            </section>
                        </main>

                        <aside className="learning-player-sidebar" aria-label="Contenido del curso">
                            <header className="learning-player-sidebar-header">
                                {/* <span className="eyebrow">TU RECORRIDO</span> */}
                                <h2>{courseName}</h2>
                                {/* <p>{completedCount}/{lessons.length} lecciones completadas</p> */}
                            </header>

                            <div className="learning-player-module-list">
                                {modules.map((module) => {
                                    const moduleLessons = lessons.filter((lesson) => String(lesson.moduleId) === String(module.id));
                                    const moduleDone = moduleLessons.length > 0 && moduleLessons.every((lesson) => lesson.completed);
                                    const expanded = expandedModules.includes(module.id);
                                    return (
                                        <section className={`learning-player-module ${moduleDone ? 'is-complete' : ''}`} key={module.id}>
                                            <button className="learning-player-module-toggle" type="button" onClick={() => toggleModule(module.id)} aria-expanded={expanded}>
                                                <span className={`learning-player-module-status ${moduleDone ? 'is-complete' : ''}`}>{moduleDone ? '✓' : `M${module.position}`}</span>
                                                <span className="learning-player-module-title">Módulo {module.position}: {module.title}</span>
                                                <span className="learning-player-chevron" aria-hidden="true">{expanded ? '⌃' : '⌄'}</span>
                                            </button>

                                            {expanded && (
                                                <div className="learning-player-lesson-list">
                                                    {moduleLessons.map((lesson) => {
                                                        const isCurrent = String(lesson.id) === String(currentLessonId);
                                                        const lessonIndex = lessons.findIndex((item) => String(item.id) === String(lesson.id));
                                                        const firstPendingIndex = lessons.findIndex((item) => !item.completed);
                                                        const unlocked = lesson.completed || lessonIndex === firstPendingIndex;
                                                        return (
                                                            <button
                                                                className={`learning-player-lesson-item ${isCurrent ? 'is-current' : ''} ${lesson.completed ? 'is-complete' : ''}`}
                                                                type="button"
                                                                key={lesson.id}
                                                                disabled={!unlocked}
                                                                onClick={() => selectLesson(lesson)}
                                                            >
                                                                <span className="learning-player-lesson-status" aria-hidden="true">{lesson.completed ? '✓' : unlocked ? '▶' : '🔒'}</span>
                                                                <span className="learning-player-lesson-name">{lesson.position}: {lesson.title}</span>
                                                                {formatLessonDuration(lesson.duration_minutes) && <small>{formatLessonDuration(lesson.duration_minutes)}</small>}
                                                            </button>
                                                        );
                                                    })}
                                                    {moduleLessons.length === 0 && <p className="learning-player-no-lessons">Este módulo todavía no tiene lecciones.</p>}
                                                </div>
                                            )}
                                        </section>
                                    );
                                })}
                            </div>
                            {allLessonsCompleted &&
                                <div className="learning-player-course-finished">
                                    <span className='learning-player-course-finished-check'>✓</span>
                                    <span>¡Terminaste el curso!</span>
                                </div>}
                        </aside>
                    </div>
                )}
            </div>

            {showCompletionModal && allLessonsCompleted && (
                <div className="learning-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCompletionModal(false); }}>
                    <section className="learning-completion-modal" role="dialog" aria-modal="true" aria-labelledby="learning-completion-title">
                        <button className="learning-modal-close" type="button" onClick={() => setShowCompletionModal(false)} aria-label="Cerrar felicitación">×</button>
                        {isUxUiCourse ? (
                            <button className="learning-medal-button" type="button" onClick={() => setShowCertificateModal(true)} aria-label="Ver diploma del curso">
                                <img src={medalImage} alt="Medalla: UX/UI completado. Hacé clic para ver el diploma."></img>
                            </button>
                        ) : (
                            <>
                                <div className="learning-generic-medal" aria-hidden="true">🏅</div>
                                <h2 id="learning-completion-title">¡Felicitaciones!</h2>

                                <p>Completaste todas las lecciones de <strong>{courseName}</strong>.</p>

                                <button className="button button-primary learning-certificate-open-button" type="button" onClick={() => setShowCertificateModal(true)}>
                                    <img src={certificateIcon} alt="" aria-hidden="true" /> Ver certificado
                                </button>

                                <Link className="learning-completion-dashboard-link" to="/dashboard">Volver a mi aprendizaje</Link>
                            </>
                        )}
                    </section>
                </div>
            )}

            {showCertificateModal && (
                <div className="learning-modal-backdrop learning-certificate-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCertificateModal(false); }}>
                    <section className="learning-certificate-modal" role="dialog" aria-modal="true" aria-labelledby="learning-certificate-title">
                        <button className="learning-modal-close" type="button" onClick={() => setShowCertificateModal(false)} aria-label="Cerrar certificado">×</button>
                        {/* <span className="eyebrow">UN LOGRO PARA CELEBRAR</span> */}
                        {/* <h2 id="learning-certificate-title">Tu diploma</h2> */}
                        <img className="learning-certificate-preview" src={certificatePreview} alt="Vista previa del certificado de muestra de SkillUp para Diseño UX/UI" />
                        {/* <p className="learning-certificate-disclaimer">Este es un certificado de muestra con datos ilustrativos. La emisión de certificados personalizados todavía no forma parte de la API.</p> */}
                        <a className="button button-secondary" href={certificatePdf} download="Certificado-SkillUp-muestra.pdf">Descargar mi diploma PDF</a>
                    </section>
                </div>
            )}
        </section>
    );
}

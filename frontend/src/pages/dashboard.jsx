import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { createEnrollment, getMyEnrollments } from '../api/enrollments.js';
import { getStudentDashboard } from '../api/dashboard.js';
import { getCourses } from '../api/courses.js';
import { getCourseModules } from '../api/modules.js';
import { useAuth } from '../context/AuthContext.jsx';
import CourseThumbnail from '../components/courses/CourseThumbnail.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import emptyStateIllustration from '../assets/illustrations/ilustracion_de_Estado_Vacio.svg';
import { dashboardEmptyStateCopy, getCourseDescription, getCourseDurationLabel, getCourseLevelLabel, getCourseTitle } from '../content/marketingCopy.js';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

function formatDuration(minutes) {
    const value = Number(minutes);
    if (!Number.isFinite(value) || value <= 0) return 'Duración no definida';
    const hours = value / 60;
    if (hours < 1) return `${value} min`;
    return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`;
}

function formatProgress(value) {
    return Number.isFinite(Number(value)) ? `${Math.min(100, Math.max(0, Number(value)))}%` : '—';
}

function getCourseStatus(course) {
    if (!course.totalLessons) {
        return {
            label: 'Contenido en preparación',
            className: 'dashboard-course-status-pending',
            action: 'Ver curso',
        };
    }

    const progress = Number(course.progress ?? 0);
    if (progress >= 100) {
        return { label: 'Completado', className: 'dashboard-course-status-completed', action: 'Revisar curso' };
    }
    if (progress > 0) {
        return { label: 'En curso', className: 'dashboard-course-status-progress', action: 'Continuar curso' };
    }
    return { label: 'Por comenzar', className: 'dashboard-course-status-start', action: 'Comenzar curso' };
}

export default function Dashboard() {
    const { token, user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const requestedCourseId = Number(location.state?.pendingEnrollment?.courseId);
    const pendingCourseId = Number.isInteger(requestedCourseId) && requestedCourseId > 0 ? requestedCourseId : null;
    const [courses, setCourses] = useState([]);
    const [recommendedCourses, setRecommendedCourses] = useState([]);
    const [summary, setSummary] = useState(null);
    const [featuredModule, setFeaturedModule] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retryKey, setRetryKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function loadDashboard() {
            setIsLoading(true);
            setError('');

            try {
                // La inscripción iniciada como visitante se confirma recién cuando
                // el estudiante ya tiene sesión. Se procesa antes de consultar sus cursos.
                if (pendingCourseId) {
                    try {
                        await createEnrollment(pendingCourseId, token);
                    } catch (enrollmentError) {
                        const isDuplicate = enrollmentError.status === 409;
                        if (!isDuplicate) throw enrollmentError;
                    }

                    if (!active || controller.signal.aborted) return;
                    navigate('/dashboard', { replace: true, state: null });
                    return;
                }

                const [enrollments, dashboard, catalogue] = await Promise.all([
                    getMyEnrollments(token, { signal: controller.signal }),
                    getStudentDashboard(token, { signal: controller.signal }),
                    getCourses({ signal: controller.signal, token }).catch(() => []),
                ]);

                if (!active || controller.signal.aborted) return;

                const dashboardCourses = new Map(
                    dashboard.courses.map((course) => [Number(course.courseId ?? course.id), course]),
                );

                const enrolledCourses = enrollments
                    .filter((enrollment) => enrollment?.course?.id != null)
                    .map((enrollment) => {
                        const course = enrollment.course;
                        const progressData = dashboardCourses.get(Number(course.id));

                        return {
                            ...course,
                            enrollmentId: enrollment.id,
                            enrolledAt: enrollment.enrolledAt,
                            totalLessons: progressData?.totalLessons ?? 0,
                            completedLessons: progressData?.completedLessons ?? 0,
                            progress: progressData?.progress ?? null,
                        };
                    });

                const enrolledIds = new Set(enrolledCourses.map((course) => Number(course.id)));
                setCourses(enrolledCourses);
                setRecommendedCourses(catalogue.filter((course) => !enrolledIds.has(Number(course.id))).slice(0, 4));
                setSummary(dashboard.summary || {});
            } catch (requestError) {
                if (active && requestError.name !== 'AbortError') {
                    setError(getFriendlyApiMessage(requestError, pendingCourseId ? 'enrollment' : 'dashboard'));
                }
            } finally {
                if (active && !controller.signal.aborted) setIsLoading(false);
            }
        }

        loadDashboard();
        return () => {
            active = false;
            controller.abort();
        };
    }, [token, retryKey, pendingCourseId, navigate]);

    const featuredCourse = useMemo(() => {
        if (!courses.length) return null;
        return courses.find((course) => Number(course.progress) < 100) || courses[0];
    }, [courses]);

    useEffect(() => {
        if (!featuredCourse?.id || !token) {
            setFeaturedModule(null);
            return undefined;
        }

        const controller = new AbortController();
        let active = true;
        setFeaturedModule(null);

        getCourseModules(featuredCourse.id, token, { signal: controller.signal })
            .then((modules) => {
                if (active) setFeaturedModule(modules[0] || null);
            })
            .catch((requestError) => {
                if (active && requestError.name !== 'AbortError') setFeaturedModule(null);
            });

        return () => {
            active = false;
            controller.abort();
        };
    }, [featuredCourse?.id, token]);

    const firstName = user?.name || 'estudiante';
    const featuredStatus = featuredCourse ? getCourseStatus(featuredCourse) : null;
    const hasFeaturedProgress = featuredCourse?.progress !== null
        && featuredCourse?.progress !== undefined
        && Number.isFinite(Number(featuredCourse.progress));
    const featuredProgress = hasFeaturedProgress
        ? Math.min(100, Math.max(0, Number(featuredCourse.progress)))
        : null;

    return (
        <section className="student-dashboard-v2">
            <div className="container student-dashboard-container">
                {!isLoading && !error && courses.length === 0 ? (
                    <>
                        <header className="student-dashboard-v2-heading">
                            <span className="eyebrow">MI APRENDIZAJE</span>
                            <h1>¡Hola, {firstName}!</h1>
                            <p>Este es tu espacio para seguir tus cursos y acompañar tu progreso en SkillUp.</p>
                        </header>
                        <section className="student-empty-state-v2" aria-labelledby="dashboard-empty-title">
                            <img src={emptyStateIllustration} alt="" />
                            <span className="eyebrow">{dashboardEmptyStateCopy.eyebrow}</span>
                            <h2 id="dashboard-empty-title">{dashboardEmptyStateCopy.title}</h2>
                            <p>{dashboardEmptyStateCopy.description}</p>
                            <Link className="button button-primary" to="/courses">
                                {dashboardEmptyStateCopy.action}
                            </Link>
                        </section>
                    </>
                ) : (
                    <>
                        <header className="student-dashboard-v2-heading">
                            <span className="eyebrow">MI APRENDIZAJE</span>
                            <h1>¡Hola, {firstName}!</h1>
                            <p>
                                {featuredCourse && Number(featuredCourse.progress) > 0
                                    ? 'Qué bueno verte de nuevo. Seguí aprendiendo y construyendo nuevas habilidades.'
                                    : '¡Ya estás adentro! Tu camino en tecnología comienza hoy. 🚀'}
                            </p>
                        </header>

                        {!isLoading && error && (
                            <div className="student-dashboard-error">
                                <FeedbackMessage
                                    type="error"
                                    title={pendingCourseId ? "No pudimos completar tu inscripción" : "No pudimos cargar tu panel"}>{error}
                                </FeedbackMessage>
                                <button className="button button-outline" type="button" onClick={() => setRetryKey((value) => value + 1)}>
                                    Intentar nuevamente
                                </button>
                            </div>
                        )}

                        {!isLoading && !error && featuredCourse && (
                            <>
                                <section className="student-featured-course" aria-label="Tu curso destacado">
                                    <div className="student-featured-art">
                                        <CourseThumbnail course={featuredCourse} />
                                    </div>
                                    <div className="student-featured-content">
                                        <span className={`dashboard-course-status ${featuredStatus.className}`}>
                                            {featuredStatus.label}
                                        </span>
                                        <h2>{getCourseTitle(featuredCourse)}</h2>
                                        {featuredModule && (
                                            <p className="student-featured-module">
                                                Módulo {featuredModule.position}: {featuredModule.title}
                                            </p>
                                        )}
                                        <p className="student-featured-description">
                                            {getCourseDescription(featuredCourse)}
                                        </p>
                                        <div className="student-featured-meta">
                                            <span><strong>Nivel</strong>{getCourseLevelLabel(featuredCourse)}</span>
                                            <span><strong>Duración</strong>{getCourseDurationLabel(featuredCourse, formatDuration)}</span>
                                            <span><strong>Lecciones</strong>{featuredCourse.totalLessons || 'En preparación'}</span>
                                        </div>
                                        <div className="student-featured-progress">
                                            <div className="student-featured-progress-heading">
                                                <span>Tu progreso</span>
                                                <strong>{featuredProgress === null ? 'Aún no disponible' : formatProgress(featuredProgress)}</strong>
                                            </div>
                                            {featuredProgress !== null ? (
                                                <div className="student-progress-track" role="progressbar" aria-label={`Progreso de ${getCourseTitle(featuredCourse)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={featuredProgress}>
                                                    <span style={{ width: `${featuredProgress}%` }} />
                                                </div>
                                            ) : (
                                                <p>El progreso se habilitará cuando el curso tenga lecciones disponibles.</p>
                                            )}
                                            {featuredCourse.totalLessons > 0 && (
                                                <small>{featuredCourse.completedLessons} de {featuredCourse.totalLessons} lecciones completadas</small>
                                            )}
                                        </div>
                                        <div className="student-featured-actions">
                                            <Link className="button button-primary" to={`/courses/${featuredCourse.id}/start`}>
                                                {featuredStatus.action}
                                            </Link>
                                            {/* <Link className="text-button" to={`/courses/${featuredCourse.id}`}>Ver detalles</Link> */}
                                        </div>
                                    </div>
                                </section>

                                <section className="student-recommendations" aria-labelledby="student-recommendations-title">
                                    <div className="student-recommendations-heading">
                                        <div>
                                            <span className="eyebrow">SEGUÍ DESCUBRIENDO</span>
                                            <h2 id="student-recommendations-title">Explorá más cursos</h2>
                                        </div>
                                        <Link className="button button-outline button-small" to="/courses">Ver catálogo completo</Link>
                                    </div>
                                    {recommendedCourses.length > 0 ? (
                                        <div className="student-recommendation-grid">
                                            {recommendedCourses.map((course) => (
                                                <Link className="student-recommendation-card" to={`/courses/${course.id}`} key={course.id}>
                                                    <CourseThumbnail
                                                        course={course}
                                                        className="student-recommendation-art"
                                                    />
                                                    <div>
                                                        <h3>{getCourseTitle(course)}</h3>
                                                        <span
                                                            className="student-recommendation-meta"
                                                            style={{ color: "#090e95" }}
                                                        >
                                                            {getCourseDurationLabel(course, formatDuration)}
                                                        </span>
                                                    </div>
                                                    <span className="student-recommendation-arrow" aria-hidden="true">↗</span>
                                                </Link>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="student-recommendations-note">Ya estás explorando todos los cursos disponibles.</p>
                                    )}
                                </section>

                                <aside className="student-progress-banner">
                                    <span className="student-progress-banner-icon" aria-hidden="true">🏆</span>
                                    <div>
                                        <h2>¡Seguí avanzando!</h2>
                                        <p>Cada curso te acerca a tus objetivos.</p>
                                    </div>
                                    <a className="button button-outline" href="#mis-cursos">Ver mi progreso</a>
                                </aside>

                                <section className="student-all-courses" id="mis-cursos" aria-labelledby="student-all-courses-title">
                                    <div className="student-recommendations-heading">
                                        <div>
                                            <span className="eyebrow">TU RECORRIDO</span>
                                            <h2 id="student-all-courses-title">Mis cursos ({summary?.totalCourses ?? courses.length})</h2>
                                        </div>
                                    </div>
                                    <div className="student-all-courses-list">
                                        {courses.map((course) => {
                                            const courseStatus = getCourseStatus(course);
                                            const hasProgress = course.progress !== null && course.progress !== undefined && Number.isFinite(Number(course.progress));
                                            const progress = hasProgress ? Math.min(100, Math.max(0, Number(course.progress))) : null;
                                            return (
                                                <article className="student-all-course-row" key={course.enrollmentId || course.id}>
                                                    <CourseThumbnail course={course} className="student-all-course-art" />
                                                    <div className="student-all-course-copy">
                                                        <span className={`dashboard-course-status ${courseStatus.className}`}>{courseStatus.label}</span>
                                                        <h3>{getCourseTitle(course)}</h3>
                                                        <p>{getCourseLevelLabel(course)} · {getCourseDurationLabel(course, formatDuration)}</p>
                                                        {progress !== null && <div className="student-all-course-progress"><span style={{ width: `${progress}%` }} /></div>}
                                                    </div>
                                                    <Link className="button button-outline button-small" to={`/courses/${course.id}/start`}>Abrir curso</Link>
                                                </article>
                                            );
                                        })}
                                    </div>
                                </section>
                            </>
                        )}
                    </>
                )}

                {isLoading && (
                    <div className="student-dashboard-loading-v2" aria-live="polite">
                        <LoadingSpinner label="Cargando tu aprendizaje" size="medium" />
                        <div>
                            <strong>Estamos preparando tu espacio.</strong>
                            <span>Buscamos tus cursos y tu progreso.</span>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}

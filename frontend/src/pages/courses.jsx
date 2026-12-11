import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { getCourses } from '../api/courses.js';
import { useAuth } from '../context/AuthContext.jsx';
import CourseThumbnail from '../components/courses/CourseThumbnail.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getCourseDescription, getCourseDurationLabel, getCourseLevelLabel, getCourseTitle } from '../content/marketingCopy.js';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

function formatDuration(minutes) {
    if (!Number.isFinite(Number(minutes)) || Number(minutes) <= 0) return 'Duración no definida';
    const hours = Number(minutes) / 60;
    if (hours < 1) return `${minutes} min`;
    return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} h`;
}

function formatPrice(price) {
    const amount = Number(price);
    return !Number.isFinite(amount) || amount === 0
        ? 'Gratuito'
        : `$ ${amount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function Courses() {
    const location = useLocation();
    const { token } = useAuth();
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    const loadCourses = useCallback(async (signal) => {
        setError('');
        const result = await getCourses({ signal, token });
        setCourses(result);
    }, [token]);

    const searchTerm = new URLSearchParams(location.search).get('search')?.trim() || '';
    const filteredCourses = useMemo(() => {
        if (!searchTerm) return courses;
        const normalizedTerm = searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        return courses.filter((course) => {
            const searchableText = [
                getCourseTitle(course),
                getCourseDescription(course),
                getCourseLevelLabel(course),
                course.category?.name,
            ].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
            return searchableText.includes(normalizedTerm);
        });
    }, [courses, searchTerm]);

    useEffect(() => {
        const controller = new AbortController();
        loadCourses(controller.signal)
            .catch((requestError) => {
                if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'courseList'));
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });
        return () => controller.abort();
    }, [loadCourses]);

    return (
        <section className="container page-section">
            <div className="page-heading">
                <span className="eyebrow">APRENDÉ ALGO NUEVO</span>
                <h1>Encontrá tu próximo curso</h1>
                <p>Elegí un tema, explorá nuevas ideas y empezá a desarrollar tus habilidades.</p>
            </div>

            <div className="courses-toolbar">
                <div>
                    <strong className="results-label">{searchTerm ? `Resultados para “${searchTerm}”` : 'Catálogo disponible'}</strong>
                    {!isLoading && !error && <span className="results-count">{filteredCourses.length} {filteredCourses.length === 1 ? 'curso' : 'cursos'}</span>}
                </div>
                <span className="api-status-label">Datos actualizados desde SkillUp</span>
            </div>

            {isLoading && <div className="loading-state"><LoadingSpinner label="Cargando catálogo" /> Cargando cursos…</div>}
            {error && (
                <div className="api-state api-state-error">
                    <FeedbackMessage type="error" title="No pudimos cargar el catálogo">{error}</FeedbackMessage>
                    <button className="button button-outline button-small" type="button" onClick={() => window.location.reload()}>Reintentar</button>
                </div>
            )}
            {!isLoading && !error && courses.length === 0 && (
                <div className="api-state">
                    <h2>Todavía no hay cursos publicados.</h2>
                    <p>Cuando se agreguen cursos a SkillUp, aparecerán en este catálogo.</p>
                </div>
            )}

            {!isLoading && !error && courses.length > 0 && filteredCourses.length === 0 && (
                <div className="api-state courses-no-results">
                    <h2>No encontramos cursos con esa búsqueda.</h2>
                    <p>Probá con otro tema, categoría o nivel. También podés explorar todo el catálogo.</p>
                    <Link className="button button-outline" to="/courses">Ver todos los cursos</Link>
                </div>
            )}

            {!isLoading && !error && filteredCourses.length > 0 && (
                <div className="course-grid">
                    {filteredCourses.map((course) => (
                        <article className="course-card" key={course.id}>
                            <CourseThumbnail course={course} className="course-card-art" />
                            <div className="course-card-body">
                                <h2>{getCourseTitle(course)}</h2>

                                <div className="course-meta">
                                    <span>Nivel: {getCourseLevelLabel(course)}</span>
                                    <span>Duración: {getCourseDurationLabel(course, formatDuration)}</span>
                                </div>

                                <p>{getCourseDescription(course)}</p>
                                <div className="course-card-bottom">
                                    <strong>{formatPrice(course.price)}</strong>
                                    <Link className="button button-primary" to={`/courses/${course.id}`}>Ver más</Link>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}
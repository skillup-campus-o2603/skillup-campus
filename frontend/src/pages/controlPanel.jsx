import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getCourses } from '../api/courses.js';
import { useAuth } from '../context/AuthContext.jsx';
import CourseThumbnail from '../components/courses/CourseThumbnail.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

export default function ControlPanel() {
    const { user, token } = useAuth();
    const [courses, setCourses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setIsLoading(true);
        setError('');
        getCourses({ signal: controller.signal, token })
            .then((data) => { if (!controller.signal.aborted) setCourses(data); })
            .catch((requestError) => { if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'courseList')); })
            .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
        return () => controller.abort();
    }, [retry, token]);

    return (
        <section className="container page-section teacher-panel-page">
            <div className="page-heading"><span className="eyebrow">ESPACIO DOCENTE</span>
                <h1>¡Hola{user?.name ? `, ${user.name}` : ''}!</h1>
                <p>Accedé al contenido de los cursos que tenés asignados y organizá sus módulos y lecciones.</p>
            </div>
            <FeedbackMessage type="info">El backend todavía no ofrece un endpoint para listar tus asignaciones. Por eso se muestra el catálogo general; al abrir el contenido, el servidor verifica que estés asignado al curso.</FeedbackMessage>
            
            {isLoading &&
                <div className="loading-state">
                    <LoadingSpinner label="Cargando cursos" /> Cargando cursos…
                </div>}
            {!isLoading && error &&
                <div className="api-state"><FeedbackMessage type="error">{error}</FeedbackMessage>
                    <button className="button button-outline" type="button" onClick={() => setRetry((value) => value + 1)}>Reintentar</button>
                </div>}
            {!isLoading && !error && courses.length === 0 &&
                <div className="api-state">
                    <h2>No hay cursos para mostrar.</h2>
                    <p>Cuando existan cursos publicados, vas a poder acceder a sus contenidos si tenés asignación.</p>
                </div>}

            {!isLoading && !error && courses.length > 0 &&
                <div className="teacher-course-grid">{courses.map((course) => (
                    <article className="teacher-course-card" key={course.id}>
                        <CourseThumbnail course={course} className="teacher-course-art" />
                        <div className="teacher-course-body"><span className="eyebrow">{course.category?.name || 'SKILLUP CAMPUS'}</span>
                            <h2>{course.title}</h2>
                            <p>{course.description}</p>
                            <Link className="button button-primary button-full" to={`/courses/${course.id}/content`}>Abrir módulos y lecciones</Link>
                        </div>
                    </article>
                ))}
                </div>}
        </section>
    );
}
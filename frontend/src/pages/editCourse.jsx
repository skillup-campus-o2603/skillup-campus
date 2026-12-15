import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getCourseById, updateCourse } from '../api/courses.js';
import CourseForm from '../components/courses/CourseForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage, marketingMessages } from '../utils/apiMessages.js';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';

export default function EditCourse() {
    const { id } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();
    const [course, setCourse] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [showModulePrompt, setShowModulePrompt] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        getCourseById(id, { signal: controller.signal, token })
            .then(setCourse)
            .catch((requestError) => {
                if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'courseDetails'));
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });
        return () => controller.abort();
    }, [id, token]);

    useEffect(() => {
        if (!showModulePrompt) return undefined;
        function closeOnEscape(event) {
            if (event.key === 'Escape') returnToAdministration();
        }
        window.addEventListener('keydown', closeOnEscape);
        return () => window.removeEventListener('keydown', closeOnEscape);
    }, [showModulePrompt]);

    async function handleUpdate(payload) {
        setIsSaving(true);
        try {
            await updateCourse(id, payload, token);
            setShowModulePrompt(true);
        } finally {
            setIsSaving(false);
        }
    }

    function returnToAdministration() {
        navigate('/controlPanelAdmin', {
            replace: true,
            state: { message: marketingMessages.courseUpdated },
        });
    }

    function goToCourseContent() {
        navigate(`/courses/${id}/content`, {
            replace: true,
            state: { message: 'Los cambios del curso se guardaron correctamente.' },
        });
    }

    return (
        <section className="container page-section admin-course-form-page" style={{paddingTop: "1.2rem"}}>
            <Link className="back-link" to="/controlPanelAdmin">← Volver a la administración</Link>
            <AdminSectionNav />
            <div className="page-heading">
                <h1 style={{fontSize: "3rem", fontWeight: "900", color: "var(--secondary-500)"}}>Editar curso</h1>
                <p style={{ color: "var(--primary-500)"}}>Actualizá la información del curso seleccionado.</p>
            </div>

            {isLoading && <div className="loading-state"><LoadingSpinner label="Cargando curso" /> Cargando curso…</div>}
            {error && (
                <div className="api-state">
                    <FeedbackMessage type="error">{error}</FeedbackMessage>
                    <Link className="button button-outline" to="/controlPanelAdmin">Volver</Link>
                </div>
            )}
            {!isLoading && !error && course && (
                <div className="admin-form-card">
                    <CourseForm
                        initialCourse={course}
                        onSubmit={handleUpdate}
                        submitLabel="Guardar cambios"
                        isSaving={isSaving}
                    />
                </div>
            )}

            {showModulePrompt && (
                <div
                    className="admin-module-modal-backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) returnToAdministration();
                    }}
                >
                    <section className="admin-module-modal" role="dialog" aria-modal="true" aria-labelledby="admin-module-modal-title">
                        <div className="admin-module-modal-icon" aria-hidden="true">
                            <svg viewBox="0 0 120 120" focusable="false">
                                <circle cx="60" cy="60" r="60" fill="#FFEAE5" />
                                <circle cx="43" cy="34" r="15" fill="#EF6111" />
                                <path d="M17 91V82c0-15 11-24 26-24 10 0 18 4 22 11-5 6-7 13-6 22H17Z" fill="#EF6111" />
                                <path d="M83 43l5 3 6-2 5 6-2 6 3 5-3 7 2 6-6 5-6-2-5 3-7-3-5 2-6-5 2-6-3-6 3-6-2-6 6-5 6 2z" fill="#EF6111" />
                                <circle cx="83" cy="62" r="9" fill="#FFEAE5" />
                            </svg>
                        </div>
                        <h2 id="admin-module-modal-title">¿Querés agregar un módulo ahora?</h2>
                        <div className="admin-module-modal-actions">
                            <button className="button button-outline-secondary" type="button" onClick={returnToAdministration}>Cancelar</button>
                            <button className="button button-secondary" type="button" onClick={goToCourseContent}>Agregar módulo</button>
                        </div>
                    </section>
                </div>
            )}
        </section>
    );
}

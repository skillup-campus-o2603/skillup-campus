import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getAdminTeachers, updateTeacher } from '../api/admin.js';
import AdminPersonForm from '../components/admin/AdminPersonForm.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

export default function EditTeacher() {
    const { id } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();
    const [teacher, setTeacher] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        getAdminTeachers(token, { signal: controller.signal })
            .then((items) => {
                if (controller.signal.aborted) return;
                const selected = items.find((item) => String(item.teacher_id) === String(id));
                if (!selected) throw Object.assign(new Error('No encontramos ese profesor.'), { status: 404 });
                setTeacher(selected);
            })
            .catch((requestError) => { if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'adminPerson')); })
            .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
        return () => controller.abort();
    }, [id, token]);

    async function handleUpdate(payload) {
        setIsSaving(true);
        try {
            await updateTeacher(id, payload, token);
            navigate('/teachers', { replace: true, state: { message: 'Profesor actualizado correctamente.' } });
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="container page-section admin-course-form-page">
            <Link className="back-link" to="/teachers">← Volver a profesores</Link>
            <div className="page-heading"><span className="eyebrow">ADMINISTRACIÓN</span>
                <h1>Editar profesor</h1>
                <p>Actualizá los datos del perfil. La contraseña y el rol no se modifican.</p>
            </div>
            <AdminSectionNav />
            {isLoading &&
                <div className="loading-state">
                    <LoadingSpinner label="Cargando profesor" /> Cargando datos del profesor…
                </div>}
            {error &&
                <div className="api-state">
                    <FeedbackMessage type="error">{error}</FeedbackMessage>
                    <Link className="button button-outline" to="/teachers">Volver</Link>
                </div>}
            {!isLoading && !error && teacher &&
                <div className="admin-form-card">
                    <AdminPersonForm initialPerson={teacher} isEditing roleLabel="profesor" onSubmit={handleUpdate} isSaving={isSaving} submitLabel="Guardar cambios" />
                </div>}
        </section>
    );
}

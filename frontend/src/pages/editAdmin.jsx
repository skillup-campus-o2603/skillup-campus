import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { getAdministrators, updateAdministrator } from '../api/admin.js';
import AdminPersonForm from '../components/admin/AdminPersonForm.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

export default function EditAdmin() {
    const { id } = useParams();
    const { token } = useAuth();
    const navigate = useNavigate();
    const [administrator, setAdministrator] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        getAdministrators(token, { signal: controller.signal })
            .then((items) => {
                if (controller.signal.aborted) return;
                const selected = items.find((item) => String(item.admin_id) === String(id));
                if (!selected) throw Object.assign(new Error('No encontramos ese administrador.'), { status: 404 });
                setAdministrator(selected);
            })
            .catch((requestError) => { if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'adminPerson')); })
            .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
        return () => controller.abort();
    }, [id, token]);

    async function handleUpdate(payload) {
        setIsSaving(true);
        try {
            await updateAdministrator(id, payload, token);
            navigate('/admins', { replace: true, state: { message: 'Administrador actualizado correctamente.' } });
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="container page-section admin-course-form-page">
            <Link className="back-link" to="/admins">← Volver a administradores</Link>
            <div className="page-heading"><span className="eyebrow">ADMINISTRACIÓN</span>
                <h1>Editar administrador</h1>
                <p>Actualizá los datos del perfil. La contraseña y el rol no se modifican.</p>
            </div>
            <AdminSectionNav />
            {isLoading && <div className="loading-state"><LoadingSpinner label="Cargando administrador" /> Cargando datos del administrador…</div>}
            {error && <div className="api-state"><FeedbackMessage type="error">{error}</FeedbackMessage><Link className="button button-outline" to="/admins">Volver</Link></div>}
            {!isLoading && !error && administrator && <div className="admin-form-card"><AdminPersonForm initialPerson={administrator} isEditing roleLabel="administrador" onSubmit={handleUpdate} isSaving={isSaving} submitLabel="Guardar cambios" /></div>}
        </section>
    );
}
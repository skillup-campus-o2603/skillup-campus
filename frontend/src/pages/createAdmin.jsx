import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createAdministrator } from '../api/admin.js';
import AdminPersonForm from '../components/admin/AdminPersonForm.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function CreateAdmin() {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [isSaving, setIsSaving] = useState(false);

    async function handleCreate(payload) {
        setIsSaving(true);
        try {
            await createAdministrator(payload, token);
            navigate('/admins', { replace: true, state: { message: 'Administrador creado correctamente.' } });
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="container page-section admin-course-form-page">
            <Link className="back-link" to="/admins">← Volver a administradores</Link>
            <div className="page-heading"><span className="eyebrow">ADMINISTRACIÓN</span>
                <h1>Crear administrador</h1>
                <p>Completá los datos para crear una cuenta con permisos de administración.</p>
            </div>
            <AdminSectionNav />
            <div className="admin-form-card">
                <AdminPersonForm roleLabel="administrador" onSubmit={handleCreate} isSaving={isSaving} submitLabel="Crear administrador" />
            </div>
        </section>
    );
}
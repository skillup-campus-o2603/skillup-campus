import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createTeacher } from '../api/admin.js';
import AdminPersonForm from '../components/admin/AdminPersonForm.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function CreateTeacher() {
    const { token } = useAuth();
    const navigate = useNavigate();
    const [isSaving, setIsSaving] = useState(false);

    async function handleCreate(payload) {
        setIsSaving(true);
        try {
            await createTeacher(payload, token);
            navigate('/teachers', { replace: true, state: { message: 'Profesor creado correctamente.' } });
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <section className="container page-section admin-course-form-page">
            <Link className="back-link" to="/teachers">← Volver a profesores</Link>
            <div className="page-heading"><span className="eyebrow">ADMINISTRACIÓN</span>
                <h1>Crear profesor</h1>
                <p>Completá los datos para crear una cuenta con rol Profesor.</p>
            </div>
            <AdminSectionNav />
            <div className="admin-form-card">
                <AdminPersonForm roleLabel="profesor" onSubmit={handleCreate} isSaving={isSaving} submitLabel="Crear profesor" />
            </div>
        </section>
    );
}
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getAdminStudents } from '../api/admin.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

export default function Students() {
    const { token } = useAuth();
    const [students, setStudents] = useState([]);
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setIsLoading(true);
        setError('');
        getAdminStudents(token, { signal: controller.signal })
            .then((data) => { if (!controller.signal.aborted) setStudents(data); })
            .catch((requestError) => { if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'adminUsers')); })
            .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
        return () => controller.abort();
    }, [token, retry]);

    const filtered = useMemo(() => {
        const value = query.trim().toLowerCase();
        if (!value) return students;
        return students.filter((item) => [item.name, item.surname, item.email, item.username, item.country]
            .some((field) => String(field || '').toLowerCase().includes(value)));
    }, [students, query]);

    return (
        <section className="container page-section admin-page">
            <div className="page-heading"><span className="eyebrow">GESTIÓN DE LA PLATAFORMA</span>
                <h1>Estudiantes</h1>
                <p>Consultá los perfiles de estudiantes registrados en SkillUp.</p>
            </div>
            <AdminSectionNav />
            <div className="admin-toolbar"><div><strong>{students.length}</strong><span> estudiantes registrados</span></div>
                <input className="admin-search-input" type="search" placeholder="Buscar estudiante…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar estudiantes" />
            </div>

            {isLoading &&
                <div className="loading-state">
                    <LoadingSpinner label="Cargando estudiantes" /> Cargando estudiantes…
                </div>}
            {!isLoading && error &&
                <div className="api-state">
                    <FeedbackMessage type="error">{error}</FeedbackMessage>
                    <button className="button button-outline" type="button" onClick={() => setRetry((value) => value + 1)}>Reintentar</button>
                </div>}
            {!isLoading && !error && filtered.length === 0 &&
                <div className="api-state">
                    <h2>{students.length ? 'No encontramos coincidencias.' : 'Todavía no hay estudiantes.'}</h2>
                    <p>{students.length ? 'Probá con otro término de búsqueda.' : 'Los perfiles aparecerán aquí cuando se registren nuevos estudiantes.'}</p>
                </div>}

            {!isLoading && !error && filtered.length > 0 && (
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Estudiante</th>
                                <th>Correo</th>
                                <th>Usuario</th>
                                <th>País</th>
                                <th>Promedio</th>
                            </tr>
                        </thead>
                        <tbody>{filtered.map((student) =>
                            <tr key={student.student_id}>
                                <td data-label="Estudiante"><strong>{[student.name, student.surname].filter(Boolean).join(' ') || '—'}</strong><small>Perfil #{student.student_id} · Usuario #{student.user_id}</small></td>
                                <td data-label="Correo">{student.email || '—'}</td>
                                <td data-label="Usuario">{student.username || '—'}</td>
                                <td data-label="País">{student.country || '—'}</td>
                                <td data-label="Promedio">{student.average_grade ?? 'Sin calificaciones'}</td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>
            )}
            <p className="admin-form-hint">El backend ofrece consulta de estudiantes, pero no endpoints de edición o eliminación de perfiles de estudiantes.</p>
            <Link className="back-link" to="/controlPanelAdmin">← Volver a administración</Link>
        </section>
    );
}

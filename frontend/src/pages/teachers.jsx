import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { deleteTeacher, getAdminTeachers } from '../api/admin.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

export default function Teachers() {
    const { token } = useAuth();
    const location = useLocation();
    const [teachers, setTeachers] = useState([]);
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState(location.state?.message || '');
    const [retry, setRetry] = useState(0);
    const [deletingId, setDeletingId] = useState(null);

    const loadTeachers = useCallback(async (signal) => {
        const data = await getAdminTeachers(token, { signal });
        if (!signal?.aborted) setTeachers(data);
    }, [token]);

    useEffect(() => {
        const controller = new AbortController();
        setIsLoading(true);
        setError('');
        loadTeachers(controller.signal)
            .catch((requestError) => { if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'adminUsers')); })
            .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
        return () => controller.abort();
    }, [loadTeachers, retry]);

    const filtered = useMemo(() => {
        const value = query.trim().toLowerCase();
        if (!value) return teachers;
        return teachers.filter((item) => [item.name, item.surname, item.email, item.username, item.country]
            .some((field) => String(field || '').toLowerCase().includes(value)));
    }, [teachers, query]);

    async function handleDelete(teacher) {
        if (!window.confirm(`¿Seguro que querés eliminar a ${teacher.name} ${teacher.surname}? Esta acción elimina su usuario asociado y no se puede deshacer.`)) return;
        setDeletingId(teacher.teacher_id);
        setError('');
        setNotice('');
        try {
            await deleteTeacher(teacher.teacher_id, token);
            setTeachers((current) => current.filter((item) => item.teacher_id !== teacher.teacher_id));
            setNotice('El profesor y su usuario asociado se eliminaron correctamente.');
        } catch (requestError) {
            setError(getFriendlyApiMessage(requestError, 'adminPersonDeleteTeacher'));
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <section className="container page-section admin-page teachers-page">
            <div className="page-heading"><span className="eyebrow">GESTIÓN DE LA PLATAFORMA</span>
                <h1>Profesores</h1>
                <p>Creá, consultá, editá y administrá los perfiles de profesores.</p>
            </div>
            <AdminSectionNav />
            <div className="admin-toolbar">
                <div><strong>{teachers.length}</strong><span> profesores registrados</span></div>
                <div className="admin-toolbar-actions">
                    <input className="admin-search-input" type="search" placeholder="Buscar profesor…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar profesores" />
                    <Link className="button button-secondary" to="/createTeacher">Crear profesor</Link>
                </div>
            </div>

            {notice && <FeedbackMessage type="success">{notice}</FeedbackMessage>}
            {error && <FeedbackMessage type="error" title="No pudimos completar la operación">{error}</FeedbackMessage>}

            {isLoading &&
                <div className="loading-state">
                    <LoadingSpinner label="Cargando profesores" /> Cargando profesores…
                </div>}
            {!isLoading && !error && filtered.length === 0 &&
                <div className="api-state">
                    <h2>{teachers.length ? 'No encontramos coincidencias.' : 'Todavía no hay profesores.'}</h2>
                    <p>{teachers.length ? 'Probá con otro término.' : 'Podés crear el primer perfil de profesor.'}</p>{!teachers.length &&
                        <Link className="button button-secondary" to="/createTeacher">Crear profesor</Link>}
                </div>}

            {!isLoading && filtered.length > 0 &&
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Profesor</th>
                                <th>Correo</th>
                                <th>Usuario</th>
                                <th>País</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody> {filtered.map((teacher) =>
                            <tr key={teacher.teacher_id}>
                                <td data-label="Profesor"><strong>{teacher.name} {teacher.surname}</strong><small>Perfil #{teacher.teacher_id} · Usuario #{teacher.user_id}</small></td>
                                <td data-label="Correo">{teacher.email || '—'}</td>
                                <td data-label="Usuario">{teacher.username || '—'}</td>
                                <td data-label="País">{teacher.country || '—'}</td>
                                <td data-label="Acciones">
                                    <div className="admin-table-actions">
                                        <Link className="button button-outline button-small" to={`/editTeacher/${teacher.teacher_id}`}>Editar</Link>
                                        <button
                                            className="button button-danger button-danger-ghost button-small"
                                            type="button"
                                            onClick={() => handleDelete(teacher)} disabled={deletingId === teacher.teacher_id}>{deletingId === teacher.teacher_id ? 'Eliminando…' : 'Eliminar'}
                                        </button>
                                    </div>
                                </td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>}
            <p className="admin-form-hint">El backend impide eliminar profesores que tengan cursos asignados (409 Conflict).</p>
        </section>
    );
}
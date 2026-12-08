import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { deleteAdministrator, getAdministrators } from '../api/admin.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

export default function Admins() {
    const { token, user } = useAuth();
    const location = useLocation();
    const [administrators, setAdministrators] = useState([]);
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState(location.state?.message || '');
    const [retry, setRetry] = useState(0);
    const [deletingId, setDeletingId] = useState(null);

    const loadAdministrators = useCallback(async (signal) => {
        const data = await getAdministrators(token, { signal });
        if (!signal?.aborted) setAdministrators(data);
    }, [token]);

    useEffect(() => {
        const controller = new AbortController();
        setIsLoading(true);
        setError('');
        loadAdministrators(controller.signal)
            .catch((requestError) => { if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'adminUsers')); })
            .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
        return () => controller.abort();
    }, [loadAdministrators, retry]);

    const filtered = useMemo(() => {
        const value = query.trim().toLowerCase();
        if (!value) return administrators;
        return administrators.filter((item) => [item.name, item.surname, item.email, item.username, item.country]
            .some((field) => String(field || '').toLowerCase().includes(value)));
    }, [administrators, query]);

    async function handleDelete(administrator) {
        if (String(administrator.user_id) === String(user?.id)) {
            setError('No podés eliminar tu propia cuenta de administrador.');
            return;
        }
        if (administrators.length <= 1) {
            setError('No se puede eliminar al último administrador registrado.');
            return;
        }
        if (!window.confirm(`¿Seguro que querés eliminar a ${administrator.name} ${administrator.surname}? Se eliminará también su usuario asociado.`)) return;

        setDeletingId(administrator.admin_id);
        setError('');
        setNotice('');
        try {
            await deleteAdministrator(administrator.admin_id, token);
            setAdministrators((current) => current.filter((item) => item.admin_id !== administrator.admin_id));
            setNotice('El administrador y su usuario asociado se eliminaron correctamente.');
        } catch (requestError) {
            setError(getFriendlyApiMessage(requestError, 'adminPersonDeleteAdministrator'));
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <section className="container page-section admin-page">
            <div className="page-heading"><span className="eyebrow">GESTIÓN DE LA PLATAFORMA</span><h1>Administradores</h1><p>Administrá las cuentas con permisos de administración de SkillUp.</p></div>
            <AdminSectionNav />
            <div className="admin-toolbar">
                <div><strong>{administrators.length}</strong><span> administradores registrados</span></div>
                <div className="admin-toolbar-actions">
                    <input className="admin-search-input" type="search" placeholder="Buscar administrador…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar administradores" />
                    <Link className="button button-primary" to="/createAdmin">+ Crear administrador</Link>
                </div>
            </div>

            {notice && <FeedbackMessage type="success">{notice}</FeedbackMessage>}
            {error && <FeedbackMessage type="error" title="No pudimos completar la operación">{error}</FeedbackMessage>}
            {isLoading &&
                <div className="loading-state">
                    <LoadingSpinner label="Cargando administradores" /> Cargando administradores…
                </div>}
            {!isLoading && !error && filtered.length === 0 &&
                <div className="api-state">
                    <h2>{administrators.length ? 'No encontramos coincidencias.' : 'No hay administradores para mostrar.'}</h2>
                    <p>{administrators.length ? 'Probá con otro término.' : 'El backend debe conservar siempre al menos un administrador.'}</p>
                </div>}

            {!isLoading && filtered.length > 0 &&
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Administrador</th>
                                <th>Correo</th>
                                <th>Usuario</th>
                                <th>País</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((administrator) => {
                                const isSelf = String(administrator.user_id) === String(user?.id);
                                const isLast = administrators.length <= 1;
                                return <tr key={administrator.admin_id}>
                                    <td data-label="Administrador"><strong>{administrator.name} {administrator.surname}</strong><small>Perfil #{administrator.admin_id} · Usuario #{administrator.user_id}{isSelf ? ' · Tu cuenta' : ''}</small></td>
                                    <td data-label="Correo">{administrator.email || '—'}</td>
                                    <td data-label="Usuario">{administrator.username || '—'}</td>
                                    <td data-label="País">{administrator.country || '—'}</td>
                                    <td data-label="Acciones">
                                        <div className="admin-table-actions">
                                            <Link className="button button-outline button-small" to={`/editAdmin/${administrator.admin_id}`}>Editar</Link>
                                            <button className="button button-danger button-small" type="button" onClick={() => handleDelete(administrator)} disabled={isSelf || isLast || deletingId === administrator.admin_id} title={isSelf ? 'No podés eliminar tu propia cuenta' : isLast ? 'Debe quedar al menos un administrador' : ''}>{deletingId === administrator.admin_id ? 'Eliminando…' : 'Eliminar'}</button>
                                        </div>
                                    </td>
                                </tr>;
                            })}
                        </tbody>
                    </table>
                </div>}
            <p className="admin-form-hint">Por seguridad, no podés eliminar tu propia cuenta ni al último administrador. El backend aplica ambas restricciones.</p>
        </section>
    );
}
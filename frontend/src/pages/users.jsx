import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getAdminUsers } from '../api/admin.js';
import { useAuth } from '../context/AuthContext.jsx';
import AdminSectionNav from '../components/admin/AdminSectionNav.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';

function displayRole(role) {
    return typeof role === 'string' ? role : role?.name || 'Sin rol';
}

export default function Users() {
    const { token } = useAuth();
    const [users, setUsers] = useState([]);
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        setIsLoading(true);
        setError('');
        getAdminUsers(token, { signal: controller.signal })
            .then((data) => { if (!controller.signal.aborted) setUsers(data); })
            .catch((requestError) => {
                if (requestError.name !== 'AbortError') setError(getFriendlyApiMessage(requestError, 'adminUsers'));
            })
            .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
        return () => controller.abort();
    }, [token, retry]);

    const filteredUsers = useMemo(() => {
        const normalized = query.trim().toLowerCase();
        if (!normalized) return users;
        return users.filter((person) => [person.name, person.surname, person.email, person.username, displayRole(person.role)]
            .some((value) => String(value || '').toLowerCase().includes(normalized)));
    }, [users, query]);

    return (
        <section className="container page-section admin-page" style={{ paddingTop: "0.25rem" }}>
            <Link className="back-link" to="/controlPanelAdmin">← Volver</Link>
            <AdminSectionNav />
            <div className="admin-toolbar" style={{ marginTop: "3rem" }}>
                <div><strong>{users.length}</strong><span> cuentas registradas</span></div>
                <input className="admin-search-input" type="search" placeholder="Buscar usuario…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Buscar usuarios" />
            </div>
            <div className="page-heading" style={{ marginBottom: "1rem" }}>
                <h1 style={{ fontSize: "3rem", fontWeight: "900", color: "var(--secondary-500)" }}>Todos los usuarios</h1>
            </div>

            {isLoading &&
                <div className="loading-state">
                    <LoadingSpinner label="Cargando usuarios" /> Cargando usuarios…
                </div>}
            {!isLoading && error &&
                <div className="api-state">
                    <FeedbackMessage type="error">{error}</FeedbackMessage>
                    <button className="button button-outline" type="button" onClick={() => setRetry((value) => value + 1)}>Reintentar</button>
                </div>}
            {!isLoading && !error && filteredUsers.length === 0 && (
                <div className="api-state">
                    <h2>{users.length ? 'No encontramos coincidencias.' : 'Todavía no hay usuarios.'}</h2>
                    <p>{users.length ? 'Probá con otro nombre, correo o rol.' : 'Cuando se registren cuentas, aparecerán en este listado.'}</p>{query && <button className="button button-outline" type="button" onClick={() => setQuery('')}>Limpiar búsqueda</button>}
                </div>
            )}

            {!isLoading && !error && filteredUsers.length > 0 && (
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Usuario</th>
                                <th>Correo</th>
                                <th>Nombre de usuario</th>
                                <th>País</th>
                                <th>Rol</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUsers.map((person) => {
                                const fullName = [person.name, person.surname].filter(Boolean).join(' ') || '—';

                                return (
                                    <tr key={person.id}>
                                        <td data-label="Usuario">
                                            <strong style={{ color: 'var(--primary-500)' }}>
                                                # {person.id} <span style={{fontWeight: "normal", color: "var(--color-text-muted)", marginLeft: "0.5rem"}}>{fullName}</span>
                                            </strong>
                                        </td>
                                        <td data-label="Correo">{person.email || '—'}</td>
                                        <td data-label="Nombre de usuario">{person.username || '—'}</td>
                                        <td data-label="País">{person.country || '—'}</td>
                                        <td
                                            data-label="Rol"
                                            style={{ color: 'var(--secondary-500)', fontWeight: 'bolder' }}
                                        >
                                            {displayRole(person.role)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            <p className="admin-form-hint">Este listado es de consulta. La API no ofrece operaciones de edición o eliminación genérica de usuarios.</p>
            <Link className="button button-secondary button-big" to="/controlPanelAdmin" style={{marginTop: "1.5rem"}}>Volver a administración</Link>
        </section>
    );
}

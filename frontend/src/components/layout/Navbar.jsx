import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { getProfileRequest } from '../../api/profile.js';
import { resolveApiUrl } from '../../api/client.js';
import { landingCopy } from '../../content/marketingCopy.js';
import defaultAvatar from '../../assets/icons/navigation/icono_perfil.svg';

function navLinkClass({ isActive }) {
    return isActive ? 'nav-link nav-link-active' : 'nav-link';
}

function getRoleLabel(role) {
    const labels = {
        Student: 'Estudiante',
        Teacher: 'Docente',
        Administrator: 'Administrador',
    };
    return labels[role] || 'Usuario';
}

export default function Navbar() {
    const { user, token, isAuthenticated, signOut, updateUser } = useAuth();
    const navigate = useNavigate();
    const profileMenuRef = useRef(null);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);

    // Trae también la imagen guardada en el perfil para mostrarla en la Navbar
    // al iniciar una sesión existente o después de recargar el navegador.
    useEffect(() => {
        if (!isAuthenticated || !token) return undefined;

        let active = true;
        getProfileRequest(token)
            .then((profile) => {
                if (active && profile) updateUser(profile);
            })
            .catch(() => {
                // La Navbar conserva el avatar predeterminado si el perfil no carga.
                // Los errores 401 ya son atendidos por el AuthContext.
            });

        return () => {
            active = false;
        };
    }, [isAuthenticated, token, updateUser]);

    useEffect(() => {
        if (!profileMenuOpen) return undefined;

        function handlePointerDown(event) {
            if (!profileMenuRef.current?.contains(event.target)) {
                setProfileMenuOpen(false);
            }
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') setProfileMenuOpen(false);
        }

        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('touchstart', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('touchstart', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [profileMenuOpen]);

    useEffect(() => {
        setProfileMenuOpen(false);
    }, [isAuthenticated]);

    function handleSignOut() {
        const confirmed = window.confirm('¿Seguro que querés cerrar sesión?');
        if (!confirmed) return;

        setProfileMenuOpen(false);
        signOut();
        navigate('/', { replace: true });
    }

    const profileImage = user?.profile_image_url
        ? resolveApiUrl(user.profile_image_url)
        : defaultAvatar;
    const fullName = [user?.name, user?.surname].filter(Boolean).join(' ') || user?.username || 'Mi cuenta';

    return (
        <header className="site-header">
            {user?.role !== 'Administrator' && (
                <div className="announcement-bar">
                    <div className="container announcement-content">
                        <p>{landingCopy.announcement}</p>
                    </div>
                </div>
            )}

            <div className="container navbar landing-navbar">
                <Link className="brand" to="/" aria-label="SkillUp Campus, ir al inicio">
                    <img className="brand-logo" src="../src/assets/brand/Logo_principal_az_y_nar-horiz_WEB_HEADER.svg" alt="SkillUp" />
                </Link>

                <nav className="main-nav" aria-label="Navegación principal">
                    {user?.role !== 'Student' && user?.role !== 'Teacher' && user?.role !== 'Administrator' && (
                        <NavLink to="/" end className={navLinkClass}>Inicio</NavLink>
                    )}

                    {user?.role === 'Student' && (
                        <NavLink to="/dashboard" className={navLinkClass}>Mi aprendizaje</NavLink>
                    )}

                    {user?.role === 'Teacher' && (
                        <NavLink to="/controlPanel" className={navLinkClass}>Panel docente</NavLink>
                    )}

                    <Link className="nav-link" to="/#cursos">Catálogo</Link>

                    {user?.role !== 'Student' && user?.role !== 'Teacher' && user?.role !== 'Administrator' && (
                        <Link className="nav-link" to="/#beneficios">Nosotros</Link>
                    )}

                    {user?.role !== 'Student' && user?.role !== 'Teacher' && user?.role !== 'Administrator' && (
                        <Link className="nav-link" to="/#contacto">Contacto</Link>
                    )}

                    {/* <Link className="nav-link" to="/#testimonios">Testimonios</Link> */}
                </nav>

                <div className={`nav-actions ${isAuthenticated ? 'nav-actions-authenticated' : ''}`}>
                    {isAuthenticated ? (
                        <>
                            {user?.role === 'Administrator' && (
                                <Link className="button button-outline button-small nav-admin-link" to="/controlPanelAdmin">Administrar</Link>
                            )}

                            <div className="nav-profile" ref={profileMenuRef}>
                                <button
                                    className="nav-profile-trigger"
                                    type="button"
                                    aria-label="Abrir menú de perfil"
                                    aria-haspopup="menu"
                                    aria-expanded={profileMenuOpen}
                                    aria-controls="nav-profile-menu"
                                    onClick={() => setProfileMenuOpen((open) => !open)}
                                >
                                    <span className="nav-profile-avatar">
                                        <img
                                            src={profileImage}
                                            alt=""
                                            onError={(event) => {
                                                event.currentTarget.onerror = null;
                                                event.currentTarget.src = defaultAvatar;
                                            }}
                                        />
                                    </span>
                                    <span className="nav-profile-trigger-name">{user?.name || 'Mi perfil'}</span>
                                    <span className={`nav-profile-chevron ${profileMenuOpen ? 'is-open' : ''}`} aria-hidden="true">⌄</span>
                                </button>

                                {profileMenuOpen && (
                                    <div className="nav-profile-menu" id="nav-profile-menu" role="menu">
                                        <div className="nav-profile-menu-user">
                                            <strong>{fullName}</strong>
                                            {user?.email && <span>{user.email}</span>}
                                            <small>{getRoleLabel(user?.role)}</small>
                                        </div>
                                        <Link
                                            className="nav-profile-menu-link"
                                            to="/profile"
                                            role="menuitem"
                                            onClick={() => setProfileMenuOpen(false)}
                                        >
                                            <span className="nav-profile-menu-icon" aria-hidden="true">◉</span>
                                            Mi perfil
                                        </Link>
                                        <button className="nav-profile-menu-link nav-profile-logout" type="button" role="menuitem" onClick={handleSignOut}>
                                            <span className="nav-profile-menu-icon" aria-hidden="true">↪</span>
                                            Cerrar sesión
                                        </button>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            <Link className="button button-outline button-small" to="/login">Iniciar sesión</Link>
                            <Link className="button button-primary button-small" to="/register">Registrarse</Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}

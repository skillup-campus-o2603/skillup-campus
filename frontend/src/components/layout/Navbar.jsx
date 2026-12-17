import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { getProfileRequest } from '../../api/profile.js';
import { resolveApiUrl } from '../../api/client.js';
import { landingCopy } from '../../content/marketingCopy.js';
import defaultAvatar from '../../assets/icons/navigation/icono_perfil.svg';
import brandLogo from '../../assets/brand/Logo_principal_az_y_nar-horiz_WEB_HEADER.svg';
import brandLogoLight from '../../assets/brand/Logo_blanco-horiz_WEB_FOOTER.svg';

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
    const location = useLocation();
    const profileMenuRef = useRef(null);
    const profileTriggerRef = useRef(null);
    const cancelSignOutRef = useRef(null);
    const acceptSignOutRef = useRef(null);
    const [profileMenuOpen, setProfileMenuOpen] = useState(false);
    const [showSignOutModal, setShowSignOutModal] = useState(false);
    const [courseSearch, setCourseSearch] = useState('');
    const isStudent = isAuthenticated && user?.role === 'Student';
    const isAdministrator = isAuthenticated && user?.role === 'Administrator';

    // Supabase Storage devuelve URLs firmadas para las fotos de perfil con
    // vencimiento de 10 minutos. Las renovamos cada 9 minutos para evitar que
    // el avatar del Navbar quede apuntando a un enlace vencido.
    useEffect(() => {
        if (!isAuthenticated || !token) return undefined;

        let active = true;
        let refreshTimer;

        async function refreshSignedProfileImage() {
            let nextRefreshDelay = 9 * 60 * 1000;

            try {
                const profile = await getProfileRequest(token);
                if (active && profile) updateUser(profile);
            } catch {
                // Ante un fallo temporal, reintentamos pronto. Si el JWT venció,
                // api/client.js notificará a AuthContext y se cerrará esa sesión.
                nextRefreshDelay = 60 * 1000;
            } finally {
                if (active) {
                    refreshTimer = window.setTimeout(refreshSignedProfileImage, nextRefreshDelay);
                }
            }
        }

        refreshSignedProfileImage();

        return () => {
            active = false;
            window.clearTimeout(refreshTimer);
        };
    }, [isAuthenticated, token, updateUser]);

    useEffect(() => {
        setCourseSearch(new URLSearchParams(location.search).get('search') || '');
    }, [location.search]);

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
    }, [isAuthenticated, location.pathname]);

    useEffect(() => {
        if (!showSignOutModal) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        cancelSignOutRef.current?.focus();

        function handleModalKeyDown(event) {
            if (event.key === 'Escape') {
                event.preventDefault();
                setShowSignOutModal(false);
                profileTriggerRef.current?.focus();
                return;
            }

            if (event.key === 'Tab') {
                if (event.shiftKey && document.activeElement === cancelSignOutRef.current) {
                    event.preventDefault();
                    acceptSignOutRef.current?.focus();
                } else if (!event.shiftKey && document.activeElement === acceptSignOutRef.current) {
                    event.preventDefault();
                    cancelSignOutRef.current?.focus();
                }
            }
        }

        document.addEventListener('keydown', handleModalKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleModalKeyDown);
        };
    }, [showSignOutModal]);

    function handleSignOut() {
        setProfileMenuOpen(false);
        setShowSignOutModal(true);
    }

    function cancelSignOut() {
        setShowSignOutModal(false);
        profileTriggerRef.current?.focus();
    }

    function confirmSignOut() {
        setShowSignOutModal(false);
        signOut();
        navigate('/', { replace: true });
    }

    function handleCourseSearch(event) {
        event.preventDefault();
        const query = courseSearch.trim();
        navigate(query ? `/courses?search=${encodeURIComponent(query)}` : '/courses');
    }

    const profileImage = user?.profile_image_url
        ? resolveApiUrl(user.profile_image_url)
        : defaultAvatar;
    const fullName = [user?.name, user?.surname].filter(Boolean).join(' ') || user?.username || 'Mi cuenta';

    return (
        <header className={`site-header ${isStudent ? 'site-header-student' : ''}`}>
            {!isAuthenticated && (
                <div className="announcement-bar">
                    <div className="container announcement-content">
                        <p>{landingCopy.announcement}</p>
                    </div>
                </div>
            )}

            <div className={`container navbar landing-navbar ${isStudent ? 'student-navbar' : ''}`}>
                <Link className="brand" to="/" aria-label="SkillUp Campus, ir al inicio">
                    <img className="brand-logo" src={isStudent || isAdministrator ? brandLogoLight : brandLogo} alt="SkillUp" />
                </Link>
                {isAdministrator && (
                    <Link
                        to="/controlPanelAdmin"
                        style={{
                            fontSize: '2.0737rem',
                            color: '#ffffff',
                        }}
                    >
                        Administrador/a
                    </Link>
                )}

                <nav className={`main-nav ${isStudent ? 'main-nav-student' : ''}`} aria-label="Navegación principal">
                    {isStudent ? (
                        <>
                            <form className="nav-course-search" role="search" onSubmit={handleCourseSearch}>
                                <input
                                    type="search"
                                    aria-label="Buscar cursos"
                                    placeholder="Buscar cursos..."
                                    value={courseSearch}
                                    onChange={(event) => setCourseSearch(event.target.value)}
                                />
                                <button type="submit" aria-label="Buscar">⌕</button>
                            </form>
                            <NavLink to="/dashboard" className={navLinkClass}>Mi aprendizaje</NavLink>
                            <NavLink to="/courses" className={navLinkClass}>Cursos</NavLink>
                        </>
                    ) : (
                        <>
                            {(!isAuthenticated) && (
                                <NavLink to="/" end className={navLinkClass}>Inicio</NavLink>
                            )}

                            {user?.role === 'Teacher' && (
                                <NavLink to="/controlPanel" className={navLinkClass}>Panel docente</NavLink>
                            )}

                            {(!isAuthenticated) && (
                                <Link className="nav-link" to="/#cursos">Catálogo</Link>
                            )}

                            {!isAuthenticated && <Link className="nav-link" to="/#beneficios">Nosotros</Link>}
                            {!isAuthenticated && <Link className="nav-link" to="/#contacto">Contacto</Link>}
                        </>
                    )}
                </nav>

                <div className={`nav-actions ${isAuthenticated ? 'nav-actions-authenticated' : ''}`}>
                    {isAuthenticated ? (
                        <>
                            {/* {user?.role === 'Administrator' && (
                                <Link className="button button-outline button-small nav-admin-link" to="/controlPanelAdmin">Administrar</Link>
                            )} */}

                            <div className={`nav-profile ${isStudent ? 'nav-profile-student' : ''}`} ref={profileMenuRef}>
                                <button
                                    ref={profileTriggerRef}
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
                                    {/* <span className="nav-profile-trigger-name">{isStudent ? '' : (user?.name || 'Mi perfil')}</span> */}
                                    <span className={`nav-profile-chevron ${profileMenuOpen ? 'is-open' : ''}`} aria-hidden="true">⌄</span>
                                </button>

                                {profileMenuOpen && (
                                    <div className="nav-profile-menu" id="nav-profile-menu" role="menu">
                                        <div className="nav-profile-menu-user">
                                            <div className="nav-profile-menu-avatar">
                                                <img src={profileImage} alt="" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = defaultAvatar; }} />
                                            </div>
                                            <div>
                                                <strong>{fullName}</strong>
                                                {user?.email && <span>{user.email}</span>}
                                                <small>{getRoleLabel(user?.role)}</small>
                                            </div>
                                        </div>
                                        <Link className="nav-profile-menu-link" to="/profile" role="menuitem" onClick={() => setProfileMenuOpen(false)}>
                                            <span className="nav-profile-menu-icon" aria-hidden="true">♙</span>
                                            Mi perfil
                                        </Link>
                                        {isStudent && (
                                            <>
                                                <Link className="nav-profile-menu-link" to="/#contacto" role="menuitem" onClick={() => setProfileMenuOpen(false)}>
                                                    <span className="nav-profile-menu-icon" aria-hidden="true">◖</span>
                                                    Soporte
                                                </Link>
                                                <Link className="nav-profile-menu-link" to="/#contacto" role="menuitem" onClick={() => setProfileMenuOpen(false)}>
                                                    <span className="nav-profile-menu-icon" aria-hidden="true">✉</span>
                                                    Contacto
                                                </Link>
                                            </>
                                        )}
                                        <button className="nav-profile-menu-link nav-profile-logout" type="button" role="menuitem" onClick={handleSignOut}>
                                            <span className="nav-profile-menu-icon" aria-hidden="true">⇥</span>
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

            {showSignOutModal && (
                <div
                    className="registration-success-backdrop"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) cancelSignOut();
                    }}
                >
                    <section
                        className="registration-success-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="logout-confirmation-title"
                        aria-describedby="logout-confirmation-description"
                    >
                        <div className="registration-success-icon" aria-hidden="true">
                            <svg viewBox="0 0 64 64" focusable="false">
                                <path d="M34 10H15a4 4 0 0 0-4 4v36a4 4 0 0 0 4 4h19" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
                                <path d="M29 21l11 11-11 11M40 32H20" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.5" />
                            </svg>
                        </div>
                        <h2 id="logout-confirmation-title">¿Cerrar sesión?</h2>
                        <p id="logout-confirmation-description">
                            ¿Estás seguro de que querés cerrar tu sesión de SkillUp?
                        </p>
                        <div className="logout-confirmation-actions">
                            <button
                                ref={cancelSignOutRef}
                                className="button button-outline button-small"
                                type="button"
                                onClick={cancelSignOut}
                            >
                                Cancelar
                            </button>
                            <button
                                ref={acceptSignOutRef}
                                className="button button-secondary button-small"
                                type="button"
                                onClick={confirmSignOut}
                            >
                                Aceptar
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </header>
    );
}

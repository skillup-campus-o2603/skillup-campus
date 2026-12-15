import { Fragment } from 'react';
import { NavLink, useLocation } from 'react-router';

const sections = [
    { to: '/controlPanelAdmin', label: 'Cursos', end: true, icon: 'folder' },
    { to: '/users', label: 'Todos los usuarios', icon: 'users' },
    { to: '/students', label: 'Estudiantes', icon: 'student' },
    { to: '/teachers', label: 'Profesores', icon: 'teacher' },
    { to: '/admins', label: 'Administradores', icon: 'shield' },
];

function SectionIcon({ name }) {
    const common = {
        width: 22,
        height: 22,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
    };

    if (name === 'folder') return <svg {...common}><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /><path d="M3 9h18" /></svg>;
    if (name === 'users') return <svg {...common}><circle cx="9" cy="8" r="3" /><path d="M3.5 19v-1.2A4.8 4.8 0 0 1 8.3 13h1.4a4.8 4.8 0 0 1 4.8 4.8V19z" /><path d="M16 5.3a3 3 0 0 1 0 5.8M17 13.2a4.7 4.7 0 0 1 3.5 4.6V19" /></svg>;
    if (name === 'student') return <svg {...common}><path d="m2.5 8 9.5-5 9.5 5-9.5 5z" /><path d="M6 10v5.2c3.6 2.6 8.4 2.6 12 0V10M21.5 8v6" /><path d="M21.5 14.5v2" /></svg>;
    if (name === 'teacher') return <svg {...common}><rect x="3" y="4" width="18" height="15" rx="1.5" /><path d="M8 19v2M16 19v2M7 8h6M7 12h4M16 9h2" /><circle cx="16.5" cy="13.5" r="1.5" /></svg>;
    return <svg {...common}><path d="M12 2.8 20 6v5.5c0 5-3.4 8.1-8 9.7-4.6-1.6-8-4.7-8-9.7V6z" /><path d="m8.5 12 2.2 2.2 4.8-5" /></svg>;
}

export default function AdminSectionNav() {
    const { pathname } = useLocation();
    const isInCoursesArea = pathname === '/controlPanelAdmin'
        || pathname.startsWith('/editCourse/')
        || pathname === '/createCourse'
        || /^\/courses\/\d+\/content$/.test(pathname);

    return (
        <nav className="admin-section-nav" aria-label="Secciones de administración">
            {sections.map((section, index) => (
                <Fragment key={section.to}>
                    {index > 0 && (
                        <span className="admin-section-nav-divider" aria-hidden="true" />
                    )}
                    <NavLink
                        to={section.to}
                        end={section.end}
                        className={({ isActive }) =>
                            (isActive || (section.to === '/controlPanelAdmin' && isInCoursesArea))
                                ? 'admin-section-nav-link is-active'
                                : 'admin-section-nav-link'
                        }
                    >
                        <SectionIcon name={section.icon} />
                        <span>{section.label}</span>
                    </NavLink>
                </Fragment>
            ))}
        </nav>
    );
}

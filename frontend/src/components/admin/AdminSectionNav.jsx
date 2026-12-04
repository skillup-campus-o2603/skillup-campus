import { NavLink } from 'react-router';

const sections = [
    { to: '/controlPanelAdmin', label: 'Cursos', end: true },
    { to: '/users', label: 'Todos los usuarios' },
    { to: '/students', label: 'Estudiantes' },
    { to: '/teachers', label: 'Profesores' },
    { to: '/admins', label: 'Administradores' },
];

export default function AdminSectionNav() {
    return (
        <nav className="admin-section-nav" aria-label="Secciones de administración">
            {sections.map((section) => (
                <NavLink
                    key={section.to}
                    to={section.to}
                    end={section.end}
                    className={({ isActive }) => isActive ? 'admin-section-nav-link is-active' : 'admin-section-nav-link'}
                >
                    {section.label}
                </NavLink>
            ))}
        </nav>
    );
}

import { useEffect } from 'react';
import { Link } from 'react-router';
import profileIcon from '../../assets/icons/navigation/icono_perfil.svg';

/** Modal de acceso que acompaña el flujo de inscripción para visitantes. */
export default function AccountChoiceModal({ coursePath, courseId, onClose }) {
    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function handleKeyDown(event) {
            if (event.key === 'Escape') onClose();
        }

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    const returnState = {
        from: { pathname: coursePath },
        pendingEnrollment: { courseId: Number(courseId) },
    };

    return (
        <div
            className="account-choice-backdrop"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                className="account-choice-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="account-choice-title"
                aria-describedby="account-choice-description"
            >
                <button className="account-choice-close" type="button" onClick={onClose} aria-label="Cerrar ventana">
                    ×
                </button>
                <div className="account-choice-icon" aria-hidden="true">
                    <img src={profileIcon} alt="" />
                    <span>⚙</span>
                </div>
                <h2 id="account-choice-title">¿Ya tenés cuenta o querés crear una?</h2>
                <p id="account-choice-description">
                    Parece que ya sos parte de SkillUp. ¿Qué acción deseás realizar en este momento?
                </p>
                <div className="account-choice-actions">
                    <Link className="button button-primary" to="/login" state={returnState}>
                        Iniciar sesión
                    </Link>
                    <Link className="button button-outline" to="/register" state={returnState}>
                        Crear una cuenta
                    </Link>
                </div>
            </section>
        </div>
    );
}

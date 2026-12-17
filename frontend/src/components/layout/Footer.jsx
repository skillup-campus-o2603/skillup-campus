import { Link } from 'react-router';
import footerLogo from '../../assets/brand/Logo_blanco-horiz_WEB_FOOTER.svg';
import linkedinIcon from '../../assets/icons/socials/linkedin.svg';
import instagramIcon from '../../assets/icons/socials/instagram.svg';
import githubIcon from '../../assets/icons/socials/github.svg';

export default function Footer() {
    return (
        <footer className="site-footer landing-footer" id="contacto">
            <div className="container footer-main">
                <div className="footer-about">
                    <Link className="footer-brand" to="/" aria-label="SkillUp Campus, ir al inicio">
                        <img className="footer-brand-logo" src={footerLogo} alt="SkillUp" />
                    </Link>
                    <p>Aprendé hoy. Construí lo que sigue.</p>
                    <span className="footer-about-note">
                        Una plataforma para explorar conocimientos y desarrollar nuevas habilidades.
                    </span>
                </div>

                <div className="footer-column">
                    <h2>Explorá</h2>
                    {/* <Link to="/">Inicio</Link> */}
                    <Link to="/#beneficios">Beneficios</Link>
                    <Link to="/courses">Cursos</Link>
                    <Link to="/#testimonios">Testimonios</Link>
                </div>

                <div className="footer-column">
                    <h2>Tu cuenta</h2>
                    <Link to="/login">Inicio de sesión</Link>
                    <Link to="/controlPanelAdmin">Administración</Link>
                    <Link to="/register">Registro de estudiante</Link>
                </div>

                <div className="footer-column footer-contact-column">
                    <h2>Contacto y comunidad</h2>
                    <p>Conectate con nuestra comunidad y enterate de todas las novedades y eventos.</p>

                    <div className="footer-contact-details">
                        <div className="footer-contact-item">
                            <strong>Dirección:</strong>
                            <p>Av. Santa Fe 3240, Piso 4, Oficina B</p>
                        </div>

                        <div className="footer-contact-item">
                            <strong>Teléfono:</strong>
                            <p>+54 11 5555-0194</p>
                        </div>

                        <div className="footer-contact-item">
                            <strong>Email:</strong>
                            <p>skillup@ejemplo.com.ar</p>
                        </div>
                    </div>

                    <div className="footer-socials-wrap">
                        <span className="footer-socials-title">Canales Oficiales</span>
                        <div className="footer-socials-list">
                            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn de SkillUp Campus">
                                <img src={linkedinIcon} alt="LinkedIn" />
                            </a>
                            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram de SkillUp Campus">
                                <img src={instagramIcon} alt="Instagram" />
                            </a>
                            <a href="https://github.com" target="_blank" rel="noopener noreferrer" aria-label="GitHub de SkillUp Campus">
                                <img src={githubIcon} alt="GitHub" />
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            <div className="footer-bottom">
                <div className="container footer-bottom-inner">
                    <span>© {new Date().getFullYear()} SkillUp. Todos los derechos reservados.</span>
                    <span>Políticas y Condiciones · Preguntas Frecuentes</span>
                    <span className="footer-project-status">Términos y uso · Privacidad</span>
                </div>
            </div>
        </footer>
    );
}

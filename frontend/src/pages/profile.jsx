import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { changePasswordRequest, getProfileRequest, updateProfileRequest } from '../api/profile.js';
import { resolveApiUrl } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import FeedbackMessage from '../components/feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../components/feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../utils/apiMessages.js';
import defaultAvatar from '../assets/icons/navigation/icono_perfil.svg';

const EMPTY_FORM = {
    name: '',
    surname: '',
    username: '',
    email: '',
    country: '',
    address: '',
    telephone: '',
};

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function getRoleLabel(role) {
    const roleName = typeof role === 'object' ? role?.name : role;
    return ({
        Student: 'Estudiante',
        Teacher: 'Docente',
        Administrator: 'Administrador',
    })[roleName] || 'Usuario';
}

function profileToForm(profile) {
    return {
        name: profile?.name || '',
        surname: profile?.surname || '',
        username: profile?.username || '',
        email: profile?.email || '',
        country: profile?.country || '',
        address: profile?.address || '',
        telephone: profile?.telephone || '',
    };
}

export default function Profile() {
    const { token, updateUser, user } = useAuth();
    const fileInputRef = useRef(null);
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [selectedImage, setSelectedImage] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [removeCurrentImage, setRemoveCurrentImage] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (!previewUrl) return undefined;
        return () => URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    // El enlace firmado de la foto puede renovarse desde Navbar cada 9 minutos.
    // Sincronizamos solo la URL para no sobrescribir campos que el usuario esté editando.
    useEffect(() => {
        if (!user?.profile_image_url) return;
        setProfile((current) => current
            ? { ...current, profile_image_url: user.profile_image_url }
            : current);
    }, [user?.profile_image_url]);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function loadProfile() {
            setIsLoading(true);
            setErrorMessage('');
            try {
                const data = await getProfileRequest(token, { signal: controller.signal });
                if (!active || !data) return;

                setProfile(data);
                setForm(profileToForm(data));
                updateUser(data);
            } catch (error) {
                if (active && error.name !== 'AbortError') {
                    setErrorMessage(getFriendlyApiMessage(error, 'profile'));
                }
            } finally {
                if (active) setIsLoading(false);
            }
        }

        loadProfile();
        return () => {
            active = false;
            controller.abort();
        };
    }, [token, updateUser]);

    function handleFieldChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setErrorMessage('');
        setSuccessMessage('');
    }

    function handlePasswordFieldChange(event) {
        const { name, value } = event.target;
        setPasswordForm((current) => ({ ...current, [name]: value }));
        setPasswordError('');
        setPasswordSuccess('');
    }

    async function handlePasswordSubmit(event) {
        event.preventDefault();
        if (isChangingPassword) return;

        setPasswordError('');
        setPasswordSuccess('');

        const { currentPassword, newPassword, confirmPassword } = passwordForm;
        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordError('Completá tu contraseña actual y los dos campos de la nueva contraseña.');
            return;
        }

        if (newPassword.length < 8) {
            setPasswordError('Tu contraseña necesita al menos 8 caracteres. ¡Probá con una un poco más larga!');
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError('Las nuevas contraseñas no coinciden. Revisá ambos campos.');
            return;
        }

        setIsChangingPassword(true);
        try {
            await changePasswordRequest({ currentPassword, newPassword }, token);
            setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
            setPasswordSuccess('¡Contraseña actualizada! La próxima vez que ingreses, usá tu nueva contraseña.');
        } catch (requestError) {
            setPasswordError(getFriendlyApiMessage(requestError, 'profilePassword'));
        } finally {
            setIsChangingPassword(false);
        }
    }

    function handleImageSelection(event) {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            setErrorMessage('Elegí una imagen JPG, JPEG, PNG o WEBP.');
            return;
        }

        if (file.size > MAX_IMAGE_SIZE) {
            setErrorMessage('La imagen no puede superar los 2 MB. Elegí un archivo más liviano.');
            return;
        }

        setSelectedImage(file);
        setRemoveCurrentImage(false);
        setPreviewUrl(URL.createObjectURL(file));
        setErrorMessage('');
        setSuccessMessage('');
    }

    function handleRemoveImage() {
        setSelectedImage(null);
        setPreviewUrl('');
        setRemoveCurrentImage(Boolean(profile?.profile_image_url));
        setErrorMessage('');
        setSuccessMessage('');
    }

    function handleRestoreImage() {
        setRemoveCurrentImage(false);
        setErrorMessage('');
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setErrorMessage('');
        setSuccessMessage('');

        const requiredFields = ['name', 'surname', 'username', 'email', 'country'];
        if (requiredFields.some((field) => !String(form[field] || '').trim())) {
            setErrorMessage('Completá nombre, apellido, usuario, correo electrónico y país para guardar los cambios.');
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setErrorMessage('El correo parece estar incompleto. Revisá que esté bien escrito.');
            return;
        }

        const formData = new FormData();
        formData.append('name', form.name.trim());
        formData.append('surname', form.surname.trim());
        formData.append('username', form.username.trim());
        formData.append('email', form.email.trim().toLowerCase());
        formData.append('country', form.country.trim());
        formData.append('address', form.address.trim());
        formData.append('telephone', form.telephone.trim());

        if (selectedImage) {
            formData.append('profile_image', selectedImage);
        } else if (removeCurrentImage) {
            formData.append('remove_profile_image', 'true');
        }

        setIsSaving(true);
        try {
            const updatedProfile = await updateProfileRequest(formData, token);
            if (updatedProfile) {
                setProfile(updatedProfile);
                setForm(profileToForm(updatedProfile));
                updateUser(updatedProfile);
            }
            setSelectedImage(null);
            setPreviewUrl('');
            setRemoveCurrentImage(false);
            setSuccessMessage('¡Perfil actualizado! Tus datos se guardaron correctamente.');
        } catch (error) {
            setErrorMessage(getFriendlyApiMessage(error, 'profile'));
        } finally {
            setIsSaving(false);
        }
    }

    const currentImageUrl = previewUrl
        || (removeCurrentImage ? defaultAvatar : resolveApiUrl(profile?.profile_image_url) || defaultAvatar);
    const fullName = [profile?.name, profile?.surname].filter(Boolean).join(' ') || 'Tu perfil';

    if (isLoading) {
        return (
            <section className="profile-page container">
                <div className="profile-loading">
                    <LoadingSpinner size="large" label="Cargando perfil" />
                    <p>Cargando tus datos…</p>
                </div>
            </section>
        );
    }

    if (!profile) {
        return (
            <section className="profile-page container">
                <FeedbackMessage type="error" title="No pudimos cargar tu perfil">{errorMessage || 'Intentá nuevamente en unos minutos.'}</FeedbackMessage>
                <Link className="button button-outline" to="/">Volver al inicio</Link>
            </section>
        );
    }

    return (
        <section className="profile-page container">
            <header className="profile-page-heading">
                <span className="eyebrow">TU CUENTA</span>
                <h1>Mi perfil</h1>
                <p>Administrá tus datos personales y tu imagen de perfil.</p>
            </header>

            {errorMessage && <FeedbackMessage type="error" title="No pudimos guardar los cambios">{errorMessage}</FeedbackMessage>}
            {successMessage && <FeedbackMessage type="success" title="¡Todo listo!">{successMessage}</FeedbackMessage>}

            <div className="profile-layout">
                <aside className="profile-summary-card">
                    <div className="profile-avatar-large">
                        <img
                            src={currentImageUrl}
                            alt={`Foto de perfil de ${fullName}`}
                            onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.src = defaultAvatar;
                            }}
                        />
                    </div>
                    <h2>{fullName}</h2>
                    <p className="profile-summary-username">@{profile.username}</p>
                    <span className="profile-role-badge">{getRoleLabel(profile.role)}</span>

                    <div className="profile-image-actions">
                        <input
                            ref={fileInputRef}
                            className="profile-file-input"
                            id="profile-image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleImageSelection}
                        />
                        <button className="button button-outline button-full" type="button" onClick={() => fileInputRef.current?.click()} disabled={isSaving}>
                            Cambiar foto
                        </button>
                        {(profile.profile_image_url || selectedImage) && !removeCurrentImage && (
                            <button className="profile-remove-image" type="button" onClick={handleRemoveImage} disabled={isSaving}>
                                Quitar foto
                            </button>
                        )}
                        {removeCurrentImage && (
                            <button className="profile-remove-image" type="button" onClick={handleRestoreImage} disabled={isSaving}>
                                Conservar foto actual
                            </button>
                        )}
                        <small>JPG, PNG o WEBP. Tamaño máximo: 2 MB.</small>
                    </div>
                </aside>

                <div className="profile-main-column">
                    <form className="profile-form-card" onSubmit={handleSubmit}>
                        <div className="profile-form-heading">
                            <div>
                                <h2>Información personal</h2>
                                <p>Los campos marcados con * son obligatorios.</p>
                            </div>
                        </div>

                        <div className="profile-form-grid">
                            <div className="profile-field">
                                <label htmlFor="profile-name">Nombre *</label>
                                <input
                                    id="profile-name"
                                    name="name"
                                    type="text"
                                    value={form.name}
                                    onChange={handleFieldChange}
                                    minLength={2}
                                    maxLength={100}
                                    pattern="^[a-zA-ZÀ-ÿ\u00f1\u00d1'\s]+$"
                                    title="Solo se permiten letras y espacios." //creo también permite el apóstrofe (para o'connor por ej.) y la ñ. REVISAR
                                    autoComplete="given-name"
                                    required
                                    disabled={isSaving}
                                />
                            </div>
                            <div className="profile-field">
                                <label htmlFor="profile-surname">Apellido *</label>
                                <input
                                    id="profile-surname"
                                    name="surname"
                                    type="text"
                                    value={form.surname}
                                    onChange={handleFieldChange}
                                    minLength={2}
                                    maxLength={100}
                                    pattern="^[a-zA-ZÀ-ÿ\u00f1\u00d1'\s]+$"
                                    title="Solo se permiten letras y espacios." //creo también permite el apóstrofe (para o'connor por ej.) y la ñ. REVISAR
                                    autoComplete="family-name"
                                    required
                                    disabled={isSaving}
                                />
                            </div>
                            <div className="profile-field">
                                <label htmlFor="profile-username">Nombre de usuario *</label>
                                <input
                                    id="profile-username"
                                    name="username"
                                    type="text"
                                    value={form.username}
                                    onChange={handleFieldChange}
                                    minLength={3}
                                    maxLength={100}
                                    pattern="[a-zA-Z0-9._-]+"
                                    title="Sin espacios. Solo letras, números, puntos, guiones y guiones bajos."
                                    autoComplete="username"
                                    required
                                    disabled={isSaving}
                                />
                            </div>
                            <div className="profile-field">
                                <label htmlFor="profile-email">Correo electrónico *</label>
                                <input
                                    id="profile-email"
                                    name="email"
                                    type="email"
                                    value={form.email}
                                    onChange={handleFieldChange}
                                    minLength={3}
                                    maxLength={100}
                                    pattern="^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$"
                                    title="Ingresa un correo válido (ej. usuario@dominio.com)."
                                    autoComplete="email"
                                    required
                                    disabled={isSaving}
                                />
                            </div>
                            <div className="profile-field">
                                <label htmlFor="profile-country">País *</label>
                                <input
                                    id="profile-country"
                                    name="country"
                                    type="text"
                                    value={form.country}
                                    onChange={handleFieldChange}
                                    minLength={2}
                                    maxLength={50}
                                    pattern="^[a-zA-ZÀ-ÿ\u00f1\u00d1'\s]+$"
                                    title="Solo se permiten letras y espacios."
                                    autoComplete="country-name"
                                    required
                                    disabled={isSaving}
                                />
                            </div>
                            <div className="profile-field">
                                <label htmlFor="profile-telephone">Teléfono</label>
                                <input
                                    id="profile-telephone"
                                    name="telephone"
                                    type="tel"
                                    value={form.telephone}
                                    onChange={handleFieldChange}
                                    minLength={3}
                                    maxLength={25}
                                    pattern="^\+?[0-9\s\-()]{7,25}$"
                                    title="Ingresa un teléfono válido. Solo números, espacios, guiones, paréntesis o el signo + al inicio."
                                    autoComplete="tel"
                                    disabled={isSaving}
                                />
                            </div>
                            <div className="profile-field profile-field-full">
                                <label htmlFor="profile-address">Dirección</label>
                                <input
                                    id="profile-address"
                                    name="address"
                                    type="text"
                                    value={form.address}
                                    onChange={handleFieldChange}
                                    minLength={3}
                                    maxLength={100}
                                    pattern="^[a-zA-Z0-9À-ÿ\u00f1\u00d1\s.,#°º\-]+$"
                                    title="Solo letras, números, espacios y símbolos como # ° - , ."
                                    autoComplete="street-address"
                                    disabled={isSaving} />
                            </div>
                        </div>

                        <p className="profile-form-note">Por seguridad, tu rol no se puede modificar desde esta pantalla. Podés actualizar tu contraseña en la sección Seguridad.</p>
                        <div className="profile-form-actions">
                            <Link className="button button-outline" to="/">Cancelar</Link>
                            <button className="button button-primary" type="submit" disabled={isSaving}>
                                {isSaving ? <><LoadingSpinner label="Guardando perfil" /> Guardando…</> : 'Guardar cambios'}
                            </button>
                        </div>
                    </form>
                    <form className="profile-password-card" onSubmit={handlePasswordSubmit}>
                        <div className="profile-form-heading">
                            <div>
                                <span className="eyebrow">SEGURIDAD</span>
                                <h2>Cambiar contraseña</h2>
                                <p>Actualizá tu contraseña para mantener tu cuenta protegida.</p>
                            </div>
                        </div>

                        {passwordError && (
                            <FeedbackMessage type="error" title="No pudimos cambiar tu contraseña">
                                {passwordError}
                            </FeedbackMessage>
                        )}
                        {passwordSuccess && (
                            <FeedbackMessage type="success" title="¡Todo listo!">
                                {passwordSuccess}
                            </FeedbackMessage>
                        )}

                        <div className="profile-password-grid">
                            <div className="profile-field profile-field-full">
                                <label htmlFor="profile-current-password">Contraseña actual *</label>
                                <input
                                    id="profile-current-password"
                                    name="currentPassword"
                                    type="password"
                                    value={passwordForm.currentPassword}
                                    onChange={handlePasswordFieldChange}
                                    autoComplete="current-password"
                                    minLength={8}
                                    maxLength={255}
                                    pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,255}$"
                                    title="Mínimo 8 caracteres, una mayúscula, una minúscula y un número."
                                    required
                                    disabled={isChangingPassword}
                                />
                            </div>
                            <div className="profile-field">
                                <label htmlFor="profile-new-password">Nueva contraseña *</label>
                                <input
                                    id="profile-new-password"
                                    name="newPassword"
                                    type="password"
                                    value={passwordForm.newPassword}
                                    onChange={handlePasswordFieldChange}
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={255}
                                    pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,255}$"
                                    title="Mínimo 8 caracteres, una mayúscula, una minúscula y un número."
                                    required
                                    disabled={isChangingPassword}
                                />
                            </div>
                            <div className="profile-field">
                                <label htmlFor="profile-confirm-password">Repetir nueva contraseña *</label>
                                <input
                                    id="profile-confirm-password"
                                    name="confirmPassword"
                                    type="password"
                                    value={passwordForm.confirmPassword}
                                    onChange={handlePasswordFieldChange}
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={255}
                                    pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,255}$"
                                    title="Mínimo 8 caracteres, una mayúscula, una minúscula y un número."
                                    required
                                    disabled={isChangingPassword}
                                />
                            </div>
                        </div>

                        <p className="profile-form-note">Usá al menos 8 caracteres. No compartas tu contraseña con otras personas.</p>
                        <div className="profile-form-actions">
                            <button
                                className="button button-primary"
                                type="submit"
                                disabled={isChangingPassword}
                            >
                                {isChangingPassword ? <><LoadingSpinner label="Actualizando contraseña" /> Actualizando…</> : 'Actualizar contraseña'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </section>
    );
}

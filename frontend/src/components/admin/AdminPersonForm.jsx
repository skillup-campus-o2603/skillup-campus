import { useState } from 'react';
import FeedbackMessage from '../feedback/FeedbackMessage.jsx';
import LoadingSpinner from '../feedback/LoadingSpinner.jsx';
import { getFriendlyApiMessage } from '../../utils/apiMessages.js';

const EMPTY_FORM = {
    name: '',
    surname: '',
    email: '',
    username: '',
    password: '',
    country: 'Argentina',
    address: '',
    telephone: '',
};

export default function AdminPersonForm({
    initialPerson,
    roleLabel = 'usuario',
    isEditing = false,
    onSubmit,
    submitLabel,
    isSaving = false,
}) {
    const [form, setForm] = useState(() => ({
        ...EMPTY_FORM,
        ...initialPerson,
        password: '',
        address: initialPerson?.address || '',
        telephone: initialPerson?.telephone || '',
    }));
    const [formError, setFormError] = useState('');

    function updateField(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setFormError('');

        const requiredFields = ['name', 'surname', 'email', 'username', 'country'];
        if (requiredFields.some((field) => !String(form[field] || '').trim())) {
            setFormError('Completá los campos obligatorios para continuar.');
            return;
        }

        const email = form.email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setFormError('El correo parece estar incompleto. Revisá que esté bien escrito.');
            return;
        }

        if (!isEditing && !form.password.trim()) {
            setFormError('Ingresá una contraseña inicial para crear la cuenta.');
            return;
        }

        const payload = {
            name: form.name.trim(),
            surname: form.surname.trim(),
            email,
            username: form.username.trim(),
            country: form.country.trim(),
            address: form.address.trim() || null,
            telephone: form.telephone.trim() || null,
        };

        if (!isEditing) payload.password = form.password;

        try {
            await onSubmit(payload);
        } catch (error) {
            setFormError(getFriendlyApiMessage(error, 'adminPerson'));
        }
    }

    return (
        <form className="admin-form" onSubmit={handleSubmit} noValidate>
            <div className="admin-form-grid">
                <div className="admin-field">
                    <label htmlFor="person-name">Nombre *</label>
                    <input
                        id="person-name"
                        name="name"
                        autoComplete="given-name"
                        value={form.name}
                        onChange={updateField}
                        minLength={2}
                        maxLength={100}
                        pattern="^[a-zA-ZÀ-ÿ\u00f1\u00d1'\s]+$"
                        title="Solo se permiten letras y espacios." //creo también permite el apóstrofe (para o'connor por ej.) y la ñ. REVISAR
                        required
                    />
                </div>
                <div className="admin-field">
                    <label htmlFor="person-surname">Apellido *</label>
                    <input
                        id="person-surname"
                        name="surname"
                        autoComplete="family-name"
                        value={form.surname}
                        onChange={updateField}
                        minLength={2}
                        maxLength={100}
                        pattern="^[a-zA-ZÀ-ÿ\u00f1\u00d1'\s]+$"
                        title="Solo se permiten letras y espacios." //creo también permite el apóstrofe (para o'connor por ej.) y la ñ. REVISAR
                        required
                    />
                </div>
                <div className="admin-field admin-field-full">
                    <label htmlFor="person-email">Correo electrónico *</label>
                    <input
                        id="person-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={updateField}
                        minLength={3}
                        maxLength={100}
                        pattern="^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$"
                        title="Ingresa un correo válido (ej. usuario@dominio.com)."
                        required
                    />
                </div>
                <div className="admin-field">
                    <label htmlFor="person-username">Nombre de usuario *</label>
                    <input
                        id="person-username"
                        name="username"
                        autoComplete="username"
                        value={form.username}
                        onChange={updateField}
                        minLength={3}
                        maxLength={100}
                        pattern="[a-zA-Z0-9._-]+"
                        title="Sin espacios. Solo letras, números, puntos, guiones y guiones bajos."
                        required
                    />
                </div>
                <div className="admin-field">
                    <label htmlFor="person-country">País *</label>
                    <input
                        id="person-country"
                        name="country"
                        autoComplete="country-name"
                        value={form.country}
                        onChange={updateField}
                        minLength={2}
                        maxLength={50}
                        pattern="^[a-zA-ZÀ-ÿ\u00f1\u00d1'\s]+$"
                        title="Solo se permiten letras y espacios."
                        required
                    />
                </div>
                {!isEditing && (
                    <div className="admin-field admin-field-full">
                        <label htmlFor="person-password">Contraseña inicial *</label>
                        <input
                            id="person-password"
                            name="password"
                            type="password"
                            autoComplete="new-password"
                            value={form.password}
                            onChange={updateField}
                            minLength={8}
                            maxLength={255}
                            pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,255}$"
                            title="Mínimo 8 caracteres, una mayúscula, una minúscula y un número."
                            required
                        />
                        <small>La contraseña inicial será almacenada de forma segura por el backend.</small>
                    </div>
                )}
                <div className="admin-field">
                    <label htmlFor="person-address">Dirección (opcional)</label>
                    <input
                        id="person-address"
                        name="address"
                        autoComplete="street-address"
                        value={form.address}
                        onChange={updateField}
                        minLength={3}
                        maxLength={100}
                        pattern="^[a-zA-Z0-9À-ÿ\u00f1\u00d1\s.,#°º\-]+$"
                        title="Solo letras, números, espacios y símbolos como # ° - , ."
                    />
                </div>
                <div className="admin-field">
                    <label htmlFor="person-telephone">Teléfono (opcional)</label>
                    <input
                        id="person-telephone"
                        name="telephone"
                        type="tel"
                        autoComplete="tel"
                        value={form.telephone}
                        onChange={updateField}
                        minLength={3}
                        maxLength={25}
                        pattern="^\+?[0-9\s\-()]{7,25}$"
                        title="Ingresa un teléfono válido. Solo números, espacios, guiones, paréntesis o el signo + al inicio."
                    />
                </div>
            </div>

            {isEditing && <p className="admin-form-hint">La edición no modifica la contraseña ni el rol de {roleLabel}. Si dejás dirección o teléfono vacíos, se limpiarán esos datos.</p>}
            {formError && <FeedbackMessage type="error" title={`No pudimos ${isEditing ? 'guardar los cambios' : `crear el perfil de ${roleLabel}`}`}>{formError}</FeedbackMessage>}

            <div className="admin-form-actions">
                <button className="button button-secondary" type="submit" disabled={isSaving}>
                    {isSaving ? <><LoadingSpinner label="Guardando datos" /> Guardando…</> : submitLabel || (isEditing ? 'Guardar cambios' : 'Crear')}
                </button>
            </div>
        </form>
    );
}

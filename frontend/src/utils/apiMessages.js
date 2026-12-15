export const marketingMessages = {
    requiredFields: '¡Un pequeño paso antes de continuar! Completá los campos para ingresar.',
    invalidEmail: 'El correo parece estar incompleto. Revisá que esté bien escrito.',
    shortPassword: 'Tu contraseña necesita al menos 8 caracteres. ¡Probá con una un poco más larga!',
    invalidCredentials: '¡Ups! Parece que el correo o la contraseña no coinciden. Revisá tus datos e intentá nuevamente.',
    invalidUserData: 'No pudimos validar tus datos. Revisalos o intentá recuperar tu contraseña.',
    tooManyAttempts: '¡Tomémonos un momento! Alcanzaste el límite de intentos. Esperá unos minutos antes de volver a ingresar.',
    unexpected: '¡Algo no salió como esperábamos! Estamos trabajando para solucionarlo. Intentá de nuevo en unos minutos.',
    courseCreated: '¡Nuevo curso creado con éxito! Ya forma parte de nuestro catálogo.',
    courseUpdated: '¡Cambios guardados! La información del curso se actualizó correctamente.',
    courseDeleted: 'El curso se eliminó correctamente del catálogo.',
    enrollmentCreated: '¡Ya estás inscripto! Encontrá este curso en tu panel de aprendizaje.',
    enrollmentDuplicate: 'Ya estás inscripto en este curso. Podés encontrarlo en tu panel de aprendizaje.',
};

export function getFriendlyApiMessage(error, context = 'general') {
    if (!error || error.name === 'AbortError') return '';

    const status = Number(error.status || 0);
    const rawMessage = String(error.message || '').toLowerCase();

    if (status === 429 || rawMessage.includes('too many') || rawMessage.includes('intentos')) {
        return marketingMessages.tooManyAttempts;
    }

    if (context === 'login') {
        if (status === 400) return marketingMessages.requiredFields;
        if (status === 401 || status === 404) return marketingMessages.invalidCredentials;
    }

    if (context === 'register') {
        if (status === 409) return 'Ese correo o nombre de usuario ya está registrado. Probá con otros datos o iniciá sesión.';
        if (rawMessage.includes('correo') || rawMessage.includes('email')) return marketingMessages.invalidEmail;
        if (rawMessage.includes('contraseña') || rawMessage.includes('password')) return marketingMessages.shortPassword;
        if (status === 400) return 'Revisá los datos ingresados. Completá los campos obligatorios para crear tu cuenta.';
    }

    if (context.startsWith('course') && context !== 'courseContent') {
        if (status === 400) return 'Revisá los datos del curso. Completá los campos y elegí una categoría y un nivel válidos.';
        if (status === 401) return 'Tu sesión ya no está activa. Volvé a iniciar sesión para continuar.';
        if (status === 403) return 'No tenés permisos para realizar esta acción.';
        if (status === 404) return 'No encontramos ese curso. Actualizá la página y volvé a intentarlo.';
        if (status === 409) return 'No se pudo eliminar el curso porque tiene información asociada.';
    }

    if (context === 'enrollment') {
        if (status === 400) return 'No pudimos identificar el curso. Volvé al catálogo y seleccioná un curso disponible.';
        if (status === 403) return 'La inscripción está disponible únicamente para cuentas de estudiante.';
        if (status === 404) return 'Este curso ya no está disponible. Actualizá el catálogo y volvé a intentarlo.';
        if (status === 409) {
            if (rawMessage.includes('ya estás inscrito') || rawMessage.includes('ya esta inscrito')) {
                return marketingMessages.enrollmentDuplicate;
            }
            return 'No pudimos completar la inscripción por un conflicto con los datos del curso. Actualizá la página e intentá nuevamente.';
        }
    }

    if (context === 'profilePassword') {
        if (status === 400) {
            if (rawMessage.includes('al menos 8') || rawMessage.includes('8 caracteres')) {
                return marketingMessages.shortPassword;
            }
            return 'Completá tu contraseña actual y elegí una nueva de al menos 8 caracteres.';
        }
        if (status === 401 && rawMessage.includes('contraseña actual')) {
            return 'La contraseña actual no coincide. Revisá que esté bien escrita e intentá nuevamente.';
        }
        if (status === 404) return 'No encontramos tu perfil. Cerrá sesión y volvé a ingresar.';
    }

    if (context === 'profile') {
        if (status === 400) {
            if (rawMessage.includes('2 mb') || rawMessage.includes('superar los 2')) {
                return 'La imagen no puede superar los 2 MB. Elegí un archivo más liviano.';
            }
            if (rawMessage.includes('formato de imagen')) {
                return 'El formato de imagen no es compatible. Elegí JPG, JPEG, PNG o WEBP.';
            }
            if (rawMessage.includes('no se puede subir y eliminar')) {
                return 'Elegí si querés subir una foto nueva o quitar la actual. No se pueden hacer ambas cosas a la vez.';
            }
            return 'Revisá los datos del perfil. Completá los campos obligatorios y verificá el formato del correo.';
        }
        if (status === 404) return 'No encontramos tu perfil. Cerrá sesión y volvé a ingresar.';
        if (status === 409) return 'Ese correo electrónico o nombre de usuario ya está en uso. Revisá los datos e intentá nuevamente.';
    }

    if (context === 'dashboard') {
        if (status === 403) return 'El panel de aprendizaje está disponible únicamente para estudiantes.';
        if (status === 500) return 'No pudimos cargar tu actividad académica. Intentá nuevamente en unos minutos.';
    }

    if (context === 'adminUsers' || context === 'adminPerson') {
        if (status === 400) return 'Revisá los datos ingresados. Completá los campos obligatorios y verificá sus formatos.';
        if (status === 403) return 'Esta sección está disponible únicamente para administradores.';
        if (status === 404) return 'No encontramos ese perfil. Actualizá el listado y volvé a intentarlo.';
        if (status === 409) return 'El correo electrónico o el nombre de usuario ya están registrados. Revisá los datos e intentá nuevamente.';
    }

    if (context === 'adminPersonDeleteTeacher') {
        if (status === 409) return 'No se puede eliminar este profesor porque está asignado a uno o más cursos. Primero deben resolverse esas asignaciones.';
        if (status === 404) return 'No encontramos ese profesor. Actualizá el listado y volvé a intentarlo.';
        if (status === 403) return 'No tenés permisos para administrar profesores.';
    }

    if (context === 'adminPersonDeleteAdministrator') {
        if (status === 409) return 'No se puede eliminar esta cuenta: podría ser tu propia cuenta, el último administrador o tener información relacionada.';
        if (status === 404) return 'No encontramos ese administrador. Actualizá el listado y volvé a intentarlo.';
        if (status === 403) return 'No tenés permisos para administrar administradores.';
    }

    if (context === 'courseContent') {
        if (status === 400) return 'El identificador del curso o del contenido no es válido.';
        if (status === 403) return 'No tenés acceso a este contenido. Los docentes deben estar asignados al curso y los estudiantes deben estar inscriptos.';
        if (status === 404) return 'No encontramos el curso, módulo o lección solicitados.';
    }

    if (context === 'lessonComplete') {
        if (status === 400) return 'No pudimos identificar esta lección. Actualizá el curso e intentá nuevamente.';
        if (status === 403) return 'Necesitás estar inscripto en este curso con una cuenta de estudiante para guardar tu avance.';
        if (status === 404) return 'No encontramos esta lección. Actualizá el contenido del curso e intentá nuevamente.';
    }

    if (context === 'moduleSave') {
        if (status === 400) return 'Revisá el título y la posición del módulo. La posición debe ser un número entero mayor que cero.';
        if (status === 409) return 'Ya existe un módulo con esa posición en el curso. Elegí otra posición.';
        if (status === 403) return 'No tenés permisos para modificar los módulos de este curso.';
    }

    if (context === 'moduleDelete') {
        if (status === 409) return 'No se puede eliminar este módulo porque todavía tiene lecciones asociadas.';
        if (status === 403) return 'No tenés permisos para eliminar módulos de este curso.';
    }

    if (context === 'lessonSave') {
        if (status === 400) return 'Revisá el título, contenido, duración y posición de la lección.';
        if (status === 409) return 'Ya existe una lección con esa posición en el módulo. Elegí otra posición.';
        if (status === 403) return 'No tenés permisos para modificar las lecciones de este curso.';
    }

    if (context === 'lessonDelete') {
        if (status === 409) return 'No se puede eliminar esta lección porque tiene registros de progreso asociados.';
        if (status === 403) return 'No tenés permisos para eliminar lecciones de este curso.';
    }

    if (status === 401) return 'Tu sesión ya no está activa. Volvé a iniciar sesión para continuar.';
    if (status === 403) return 'No tenés permisos para realizar esta acción.';
    if (status >= 500 || status === 0) return marketingMessages.unexpected;

    return 'No pudimos completar la operación. Revisá los datos e intentá nuevamente.';
}

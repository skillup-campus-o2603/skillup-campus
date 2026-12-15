# SkillUp Campus — Contratos de API

## 1. Información general

La API REST de **SkillUp Campus** está desarrollada con **Node.js y Express**, utiliza **Sequelize** para acceder a **PostgreSQL** y devuelve respuestas en formato JSON.

**URL base local:** `http://localhost:3001`

### Convenciones

- Las respuestas exitosas incluyen `success`, `message` y, cuando corresponde, `data`.
- Los errores incluyen `success: false` y un mensaje descriptivo.
- Los campos de entrada para cursos e inscripciones utilizan `snake_case` (por ejemplo, `course_id`, `category_id`).
- Los campos de salida compuestos utilizan `camelCase` (por ejemplo, `durationMinutes`, `enrolledAt`).
- Los identificadores de cursos, categorías y niveles son numéricos; los identificadores de usuarios pueden serializarse como cadenas.
- Las fechas devueltas por la API se expresan en formato ISO 8601.
- Los endpoints protegidos requieren `Authorization: Bearer <token>`.
- Los roles contemplados son `Administrator`, `Teacher` y `Student`.
- Las rutas públicas no requieren token JWT.

---

## 2. Estado del servidor

### GET /health

Comprueba que el servidor Express está disponible.

**Autenticación:** no requerida.

**Respuesta — 200 OK**

```json
{
  "status": "ok"
}
```

---

## 3. Catálogo y gestión de cursos

Los cursos se almacenan en la tabla `courses`. Cada curso pertenece a una categoría y tiene un nivel de dificultad. Las categorías y niveles deben existir previamente en sus respectivas tablas.

### Formato de respuesta de un curso

```json
{
  "id": 1,
  "title": "Python desde Cero: Fundamentos de Programación",
  "description": "Aprendé Python desde cero con ejercicios prácticos.",
  "category": {
    "id": 1,
    "name": "Programación"
  },
  "level": "Principiante",
  "durationMinutes": 1500,
  "imageUrl": null,
  "price": 0
}
```

**Observaciones:** `category` incluye identificador y nombre; `level` es actualmente una cadena con el nombre del nivel; `durationMinutes` expresa minutos; `imageUrl` puede ser `null`; `price` es numérico y puede valer `0`. El contenido de cada curso se organiza en módulos y lecciones. El acceso a este contenido requiere autenticación y depende del rol del usuario, de la asignación del profesor o de la inscripción del estudiante.

### GET /api/courses

Obtiene el listado de cursos almacenados en PostgreSQL.

**Autenticación:** opcional.

**Visibilidad según el usuario:**

- **Visitante:** puede consultar únicamente cursos que tengan al menos un módulo con al menos una lección.
- **Student:** puede consultar únicamente cursos que tengan al menos un módulo con al menos una lección.
- **Teacher:** puede consultar todos los cursos, incluidos aquellos que todavía no tienen contenido.
- **Administrator:** puede consultar todos los cursos, incluidos aquellos que todavía no tienen contenido.

La ruta utiliza autenticación opcional: permite realizar la consulta sin JWT y, si se envía un token, valida su formato y autenticidad para determinar los permisos correspondientes.

```json
{
  "success": true,
  "message": "Cursos obtenidos correctamente",
  "data": [
    {
      "id": 1,
      "title": "Python desde Cero: Fundamentos de Programación",
      "description": "Aprendé Python desde cero con ejercicios prácticos.",
      "category": { "id": 1, "name": "Programación" },
      "level": "Principiante",
      "durationMinutes": 1500,
      "imageUrl": null,
      "price": 0
    }
  ]
}
```

Cuando no existen cursos visibles para el usuario, `data` es `[]`.

**Respuesta — 200 OK**

Se mantiene el formato de respuesta documentado anteriormente.

**Errores posibles:**
- `401 Unauthorized`: se envió un JWT inválido o expirado.
- `500 Internal Server Error`: error interno.

### GET /api/courses/:id

Obtiene un curso específico.

**Autenticación:** opcional.

**Parámetro:** `id`, identificador numérico positivo del curso.

**Visibilidad según el usuario:**

- **Visitante y Student:** pueden consultar cursos que tengan al menos un módulo con al menos una lección.
- **Teacher y Administrator:** pueden consultar cualquier curso, incluso si todavía no tiene contenido.

Si el curso existe, pero no cumple las condiciones de visibilidad para el usuario, la API responde `404 Not Found`, con el mensaje `Curso no encontrado`.

**Respuesta — 200 OK:** devuelve un objeto con el formato de curso descrito anteriormente en `data`.

**Errores posibles:**
- `400 Bad Request`: ID de curso inválido.
- `401 Unauthorized`: se envió un JWT inválido o expirado.
- `404 Not Found`: curso inexistente o no visible para el usuario.
- `500 Internal Server Error`: error interno.

### POST /api/courses

Crea un curso.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`.

**Body — JSON**

```json
{
  "title": "Introducción a la Programación con Python",
  "description": "Aprendé los fundamentos de Python.",
  "category_id": 1,
  "duration_minutes": 1200,
  "image_url": null,
  "price": 0,
  "level_id": 1
}
```

**Campos obligatorios:** `title` (texto no vacío, máximo 150 caracteres), `description` (texto no vacío), `category_id` (entero positivo existente), `duration_minutes` (entero positivo), `level_id` (entero positivo existente).

**Campos opcionales:** `image_url` (URL HTTP/HTTPS o `null`) y `price` (número no negativo, hasta dos decimales; por defecto `0`).

**Respuesta — 201 Created**

```json
{
  "success": true,
  "message": "Curso creado correctamente",
  "data": {
    "id": 1,
    "title": "Introducción a la Programación con Python",
    "description": "Aprendé los fundamentos de Python.",
    "category": { "id": 1, "name": "Programación" },
    "level": "Principiante",
    "durationMinutes": 1200,
    "imageUrl": null,
    "price": 0
  }
}
```

**Errores posibles:** `400` (campos inválidos o referencias inexistentes), `401` (JWT ausente o inválido), `403` (rol no autorizado), `500` (error interno).

### PUT /api/courses/:id

Actualiza un curso existente. Permite enviar solo los campos que se desean modificar.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`.

**Parámetro:** `id`, identificador del curso.

**Body — JSON de ejemplo**

```json
{
  "title": "Python desde Cero: Fundamentos de Programación",
  "duration_minutes": 1500,
  "price": 0
}
```

**Campos editables:** `title`, `description`, `category_id`, `duration_minutes`, `image_url`, `price`, `level_id`.

Los campos omitidos conservan su valor. Se validan las referencias de categoría y nivel y se actualiza `updated_at`.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Curso actualizado correctamente",
  "data": {
    "id": 1,
    "title": "Python desde Cero: Fundamentos de Programación",
    "description": "Aprendé Python desde cero con ejercicios prácticos.",
    "category": { "id": 1, "name": "Programación" },
    "level": "Principiante",
    "durationMinutes": 1500,
    "imageUrl": null,
    "price": 0
  }
}
```

**Errores posibles:** `400` (datos inválidos o body vacío), `401`, `403`, `404` (curso inexistente), `500`.

### DELETE /api/courses/:id

Elimina un curso sin registros relacionados.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`.

**Parámetro:** `id`, identificador del curso. **Body:** no requerido.

Antes de eliminar, el backend verifica relaciones en `enrollments`, `modules`, `course_teachers` y `course_reviews`.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Curso eliminado correctamente"
}
```

**Respuesta — 409 Conflict**, cuando el curso tiene registros asociados:

```json
{
  "success": false,
  "message": "No se puede eliminar el curso porque tiene registros asociados"
}
```

**Otros errores posibles:** `400`, `401`, `403`, `404`, `500`.

---

## 4. Catálogos de categorías y niveles

Estos endpoints permiten cargar las opciones de los formularios de creación y edición de cursos sin depender de los cursos ya existentes. Ambos son públicos y consultan PostgreSQL.

### GET /api/categories

Devuelve todas las categorías disponibles, ordenadas alfabéticamente por nombre.

**Autenticación:** no requerida. **Body:** no requerido.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Categorías obtenidas correctamente",
  "data": [
    {
      "id": 4,
      "name": "Datos",
      "description": "Cursos de análisis de datos y bases de datos"
    },
    {
      "id": 2,
      "name": "Diseño",
      "description": "Cursos de diseño gráfico, UX y UI"
    },
    {
      "id": 3,
      "name": "Marketing",
      "description": "Cursos de marketing digital y estrategias comerciales"
    },
    {
      "id": 5,
      "name": "Negocios",
      "description": "Cursos de administración, emprendimiento y gestión"
    },
    {
      "id": 1,
      "name": "Programación",
      "description": "Cursos de desarrollo de software y programación"
    }
  ]
}
```

**Errores posibles:** `500 Internal Server Error`. Si no hay categorías, `data` es `[]`.

### GET /api/levels

Devuelve los niveles disponibles, ordenados por identificador.

**Autenticación:** no requerida. **Body:** no requerido.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Niveles obtenidos correctamente",
  "data": [
    { "id": 1, "name": "Principiante" },
    { "id": 2, "name": "Intermedio" },
    { "id": 3, "name": "Avanzado" }
  ]
}
```

**Errores posibles:** `500 Internal Server Error`. Si no hay niveles, `data` es `[]`.

---

## 5. Inscripciones de estudiantes

La tabla `enrollments` relaciona `user_id` con `course_id` y contiene una restricción única para evitar inscripciones repetidas al mismo curso. Los endpoints están protegidos con JWT y rol `Student`.

**Importante:** el identificador del estudiante se obtiene de `req.user.id`, después de verificar el JWT. El frontend **no debe enviar `user_id`**.

### POST /api/enrollments

Inscribirse en un curso existente.

**Autenticación:** JWT obligatorio. **Rol:** `Student`.

**Encabezados:**

```http
Authorization: Bearer <token>
Content-Type: application/json
```

**Body — JSON**

```json
{
  "course_id": 1
}
```

**Validaciones:** `course_id` debe ser un entero positivo, el curso debe existir y el usuario no debe tener una inscripción previa al mismo curso. La restricción única de PostgreSQL también protege ante solicitudes simultáneas.
- Además, el curso debe tener contenido disponible para que el estudiante pueda inscribirse. Se considera que un curso tiene contenido cuando posee al menos un módulo con al menos una lección.
- Si el curso todavía no tiene contenido, la API responde `409 Conflict` y no registra la inscripción.

**Respuesta — 201 Created**

```json
{
  "success": true,
  "message": "Inscripción realizada correctamente",
  "data": {
    "id": 1,
    "userId": 3,
    "courseId": 1,
    "createdAt": "2026-11-20T02:00:00.000Z"
  }
}
```

_Los IDs y la fecha del ejemplo son ilustrativos._

**Errores posibles:**

| Código                      | Situación                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `400 Bad Request`           | `course_id` inválido.                                                                                        |
| `401 Unauthorized`          | JWT ausente, inválido o expirado.                                                                            |
| `403 Forbidden`             | El usuario autenticado no tiene rol `Student`.                                                               |
| `404 Not Found`             | El curso no existe.                                                                                          |
| `409 Conflict`              | El estudiante ya está inscrito en el curso; también puede ocurrir ante conflictos de integridad referencial. |
| `500 Internal Server Error` | Error interno al registrar la inscripción.                                                                   |

**Ejemplo de inscripción duplicada — 409 Conflict**

```json
{
  "success": false,
  "message": "Ya estás inscrito en este curso"
}
```

### GET /api/enrollments/me

Devuelve las inscripciones del estudiante autenticado junto con los datos de sus cursos.

**Autenticación:** JWT obligatorio. **Rol:** `Student`. **Body:** no requerido.

**Encabezado:** `Authorization: Bearer <token>`.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Inscripciones obtenidas correctamente",
  "data": [
    {
      "id": 1,
      "enrolledAt": "2026-11-20T02:00:00.000Z",
      "course": {
        "id": 1,
        "title": "Python desde Cero: Fundamentos de Programación",
        "description": "Aprendé Python desde cero con ejercicios prácticos.",
        "category": { "id": 1, "name": "Programación" },
        "level": { "id": 1, "name": "Principiante" },
        "durationMinutes": 1500,
        "imageUrl": null,
        "price": 0
      }
    }
  ]
}
```

_Los IDs y la fecha del ejemplo son ilustrativos. En esta respuesta, `course.level` es un objeto con `id` y `name`; en `GET /api/courses`, `level` es actualmente una cadena. Conviene unificar ambos formatos antes de integrar el frontend._

Si el estudiante no tiene inscripciones, `data` es `[]`.

**Errores posibles:** `401 Unauthorized`, `403 Forbidden`, `500 Internal Server Error`.

**Privacidad:** la consulta utiliza exclusivamente el identificador obtenido del JWT; no acepta un `user_id` arbitrario para consultar inscripciones de terceros.

---

## 6. Dashboard del estudiante

Permite obtener un resumen de la actividad académica del estudiante autenticado, incluyendo sus cursos inscriptos y el progreso de cada uno.

### GET /api/dashboard

Obtiene el dashboard del estudiante autenticado.

**Autenticación:** JWT obligatorio. **Rol:** `Student`. **Body:** no requerido.

**Encabezado:**

```http
Authorization: Bearer <token>
```

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Dashboard del estudiante obtenido correctamente",
  "data": {
    "summary": {
      "totalCourses": 2,
      "inProgressCourses": 0,
      "completedCourses": 0,
      "overallProgress": null
    },
    "courses": [
      {
        "enrollmentId": 2,
        "courseId": 4,
        "title": "Python desde Cero: Fundamentos de Programación",
        "description": "Aprendé Python desde cero con ejercicios prácticos, funciones y estructuras de datos.",
        "imageUrl": null,
        "durationMinutes": 2500,
        "price": 0,
        "enrolledAt": "2026-11-20T02:42:56.648Z",
        "category": {
          "id": 1,
          "name": "Programación"
        },
        "level": {
          "id": 1,
          "name": "Principiante"
        },
        "totalLessons": 0,
        "completedLessons": 0,
        "progress": null
      }
    ]
  }
}
```

**Descripción de los datos:**

- `summary.totalCourses`: cantidad total de cursos en los que está inscripto el estudiante.
- `summary.inProgressCourses`: cantidad de cursos con contenido cuyo progreso es menor al 100 %.
- `summary.completedCourses`: cantidad de cursos completados.
- `summary.overallProgress`: porcentaje general de avance.
- `courses`: listado de cursos inscriptos con sus datos y progreso individual.
- `totalLessons`: cantidad total de lecciones del curso.
- `completedLessons`: cantidad de lecciones completadas.
- `progress`: porcentaje de avance del curso.

**Importante:** cuando un curso todavía no tiene lecciones, su progreso devuelve `null`. Si ningún curso tiene lecciones, `overallProgress` también devuelve `null`.

Cuando el estudiante no tiene inscripciones, la API devuelve `200 OK`, con las estadísticas en cero, `overallProgress: null` y `courses: []`.

**Errores posibles:**

| Código                      | Situación                                         |
| --------------------------- | ------------------------------------------------- |
| `401 Unauthorized`          | JWT ausente, inválido o expirado.                 |
| `403 Forbidden`             | El usuario autenticado no tiene rol `Student`.    |
| `500 Internal Server Error` | Error interno al obtener los datos del dashboard. |

**Privacidad:** el identificador del estudiante se obtiene exclusivamente del JWT validado por el middleware. El frontend no debe enviar `user_id`.

---

## 7. Autenticación y autorización

### POST /api/auth/register

Registra un usuario con rol `Student` y crea su perfil de estudiante.

**Autenticación:** no requerida.

**Body — JSON**

```json
{
  "name": "Ana",
  "surname": "García",
  "username": "anagarcia",
  "email": "ana@ejemplo.com",
  "password": "ClaveSegura123",
  "country": "Argentina",
  "address": "Dirección opcional",
  "telephone": "3704000000"
}
```

**Obligatorios:** `name`, `surname`, `username`, `email`, `password`, `country`.

**Opcionales:** `address`, `telephone`.

**Validaciones principales:** correo válido, nombre de usuario con formato permitido, contraseña de al menos ocho caracteres, correo y usuario únicos, tipos y longitudes correctos.

**Respuesta — 201 Created**

```json
{
  "success": true,
  "message": "Usuario registrado correctamente",
  "data": {
    "id": "1",
    "name": "Ana",
    "surname": "García",
    "username": "anagarcia",
    "email": "ana@ejemplo.com",
    "country": "Argentina",
    "role": "Student"
  }
}
```

**Errores posibles:** `400` (datos inválidos), `409` (correo o usuario duplicados), `500`.

**Seguridad:** contraseña almacenada con bcrypt; rol `Student` asignado automáticamente; usuario y perfil creados en una transacción; contraseña excluida de la respuesta.

### POST /api/auth/login

Permite iniciar sesión con correo electrónico y contraseña.

**Autenticación:** no requerida.

**Body — JSON**

```json
{
  "email": "ana@ejemplo.com",
  "password": "ClaveSegura123"
}
```

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Inicio de sesión exitoso",
  "data": {
    "user": {
      "id": "1",
      "name": "Ana",
      "surname": "García",
      "email": "ana@ejemplo.com",
      "role": "Student"
    },
    "token": "<JWT_GENERADO_POR_EL_SERVIDOR>",
    "expiresIn": "24h"
  }
}
```

**Errores posibles:** `400` (datos ausentes), `401` (credenciales inválidas), `500`.

**Seguridad:** `bcrypt.compare()` para contraseñas, JWT firmado con `HS256` mediante `JWT_SECRET`, vencimiento de 24 horas, payload con `id` y `role` más datos estándar del token.

### Middlewares de seguridad

- `authMiddleware`: valida el encabezado `Authorization`, verifica el JWT y establece `req.user = { id, role }`.
- `roleMiddleware`: verifica que el rol del usuario autenticado esté autorizado.
- `optionalAuthMiddleware`: permite acceder a determinadas rutas sin enviar JWT. Si se envía un token, valida su formato, firma y vencimiento. Cuando es válido, establece `req.user = { id, role }` para que el controlador determine los permisos. Si el token enviado es inválido o expiró, responde `401 Unauthorized`; no permite continuar como visitante.

**Ejemplo de acceso administrativo:**

```javascript
router.get(
  '/admin/users',
  authMiddleware,
  roleMiddleware('Administrator'),
  getUsers
);
```

**Ejemplo de acceso de estudiante:**

```javascript
router.get(
  '/dashboard',
  authMiddleware,
  roleMiddleware('Student'),
  getDashboard
);
```

**Códigos:** `401 Unauthorized` para autenticación ausente o inválida; `403 Forbidden` para rol no autorizado.

---

## 8. Gestión del perfil

Los endpoints permiten que el usuario autenticado consulte y actualice sus propios datos personales y su imagen de perfil.

Las rutas requieren autenticación mediante JWT. El usuario solamente puede consultar y modificar su propio perfil. El rol no puede modificarse desde estos endpoints.

### GET /api/profile

Obtiene los datos del perfil del usuario autenticado.
**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`, `Student`.  
**Body:** no requerido.
**Encabezado:**

```http
Authorization: Bearer <token>
```

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Perfil obtenido correctamente",
  "data": {
    "id": "8",
    "name": "Ana",
    "surname": "García",
    "username": "anagarcia",
    "email": "ana@ejemplo.com",
    "country": "Argentina",
    "address": null,
    "telephone": null,
    "profile_image_url": null,
    "role": {
      "id": 3,
      "name": "Student"
    }
  }
}
```

La respuesta no incluye la contraseña. `profile_image_url` puede ser `null` cuando el usuario todavía no tiene una imagen cargada.

### PUT /api/profile

Actualiza los datos personales y, opcionalmente, la imagen de perfil del usuario autenticado.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`, `Student`.
**Body:** `multipart/form-data`.

**Campos de texto editables:**

- `name`
- `surname`
- `email`
- `username`
- `country`
- `address`
- `telephone`

Los campos son opcionales para permitir actualizaciones parciales. Se validan los datos enviados y se controlan los valores únicos de email y username.

**Cambio de contraseña:**

El mismo endpoint permite actualizar la contraseña del usuario autenticado.

Para realizar el cambio se deben enviar los siguientes campos:

| Campo | Tipo | Descripción |
|---|---|---|
| `currentPassword` | String | Contraseña actual del usuario. |
| `newPassword` | String | Nueva contraseña, con un mínimo de 8 caracteres. |

**Validaciones:**
- Ambos campos son obligatorios cuando se solicita un cambio de contraseña.
- Se verifica que la contraseña actual sea correcta.
- La nueva contraseña debe tener al menos 8 caracteres.
- La contraseña nueva se almacena utilizando bcrypt.
- La contraseña nunca se devuelve en la respuesta.

**Ejemplo de solicitud — JSON:**

```json
{
  "currentPassword": "ClaveActual123",
  "newPassword": "ClaveNueva456"
}
```

**Respuesta — 200 OK:**

Devuelve el perfil actualizado, sin incluir la contraseña.

**Errores adicionales:**
- `400 Bad Request`: falta alguno de los campos o la nueva contraseña no cumple la longitud mínima.
- `401 Unauthorized`: la contraseña actual es incorrecta.

**Nota:** cuando se actualizan únicamente datos personales o la imagen, se mantienen los campos y el formato `multipart/form-data` descriptos anteriormente. Para cambiar solamente la contraseña se puede utilizar `application/json`.

**Subida de imagen:**

| Campo                  | Tipo | Descripción                                   |
| ---------------------- | ---- | --------------------------------------------- |
| `profile_image`        | File | Imagen de perfil.                             |
| `remove_profile_image` | Text | Enviar `true` para eliminar la imagen actual. |

**Restricciones de imagen:**

- Formatos permitidos: JPG, JPEG, PNG y WEBP.
- Tamaño máximo: 2 MB.
- No se puede enviar una imagen y solicitar su eliminación en la misma petición.

**Ejemplo de actualización de datos:**

```text
name = Ana María
telephone = 3704111111
```

**Ejemplo de subida:** seleccionar un archivo en el campo `profile_image`.

**Ejemplo de eliminación:**

```text
remove_profile_image = true
```

**Respuesta — 200 OK**

Devuelve el perfil actualizado, incluyendo el campo `profile_image_url`.

```json
{
  "success": true,
  "message": "Perfil actualizado correctamente",
  "data": {
    "id": "8",
    "name": "Ana María",
    "surname": "García",
    "username": "anagarcia",
    "email": "ana@ejemplo.com",
    "country": "Argentina",
    "address": null,
    "telephone": "3704111111",
    "profile_image_url": "/uploads/profile-images/imagen-generada.jpg",
    "role": {
      "id": 3,
      "name": "Student"
    }
  }
}
```

**Errores posibles:**

- `400 Bad Request`: datos inválidos, formato de imagen no permitido, archivo superior al límite o combinación de campos no permitida.
- `401 Unauthorized`: JWT ausente, inválido o expirado.
- `409 Conflict`: email o username utilizado por otro usuario.
- `500 Internal Server Error`: error interno.

### Acceso a las imágenes

Las imágenes se almacenan localmente en `backend/uploads/profile-images/` y se sirven mediante la ruta estática:

```http
GET /uploads/profile-images/:filename
```

Esta ruta no requiere autenticación.

El valor de `profile_image_url` almacenado en PostgreSQL es una ruta relativa. Para visualizar la imagen, el frontend debe combinarla con la URL base del backend.

Por ejemplo:

```text
http://localhost:3001/uploads/profile-images/imagen-generada.jpg
```

Cuando `profile_image_url` es `null`, el frontend debe mostrar una imagen predeterminada.

---

## 9. Administración de usuarios y profesores

Todos los endpoints de esta sección requieren `Authorization: Bearer <token>` y el rol `Administrator`.

### GET /api/admin/statistics

Obtiene estadísticas generales de la plataforma para el panel de control del administrador.

**Autenticación:** JWT obligatorio.

**Rol requerido:** `Administrator`.

**Body:** no requiere.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "data": {
    "courses": {
      "total": 2
    },
    "teachers": {
      "total": 2,
      "assigned": 1,
      "unassigned": 1
    },
    "students": {
      "total": 3,
      "enrolled": 2,
      "withoutEnrollments": 1
    },
    "enrollments": {
      "total": 2
    },
    "coursesRanking": [
      {
        "id": 1,
        "title": "Python: Fundamentos de Programación",
        "enrollments": 1,
        "teachers": 1
      }
    ]
  }
}
```

**Información devuelta:**

- `courses.total`: cantidad total de cursos.
- `teachers.total`: cantidad total de profesores.
- `teachers.assigned`: profesores asignados al menos a un curso.
- `teachers.unassigned`: profesores sin asignaciones.
- `students.total`: cantidad total de estudiantes.
- `students.enrolled`: estudiantes con al menos una inscripción.
- `students.withoutEnrollments`: estudiantes sin inscripciones.
- `enrollments.total`: cantidad total de inscripciones.
- `coursesRanking`: listado de cursos con sus cantidades de inscripciones y profesores asignados.

**Errores posibles:**

- `401 Unauthorized`: token ausente o inválido.
- `403 Forbidden`: el usuario no tiene rol `Administrator`.
- `500 Internal Server Error`: error al consultar las estadísticas.

### GET /api/admin/users

Lista los usuarios registrados, incluyendo los datos de su rol. No devuelve contraseñas.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`. **Parámetros/body:** ninguno.

**Respuesta — 200 OK** (ejemplo ilustrativo)

```json
{
  "success": true,
  "data": [
    {
      "id": "8",
      "name": "Ana",
      "surname": "García",
      "email": "ana@ejemplo.com",
      "username": "anagarcia",
      "country": "Argentina",
      "address": null,
      "telephone": null,
      "role": { "id": 3, "name": "Student" }
    }
  ]
}
```

**Errores:** `401` JWT ausente/inválido; `403` rol distinto de Administrator; `500` error interno.

### GET /api/admin/students

Lista los perfiles de estudiantes junto con los datos de sus usuarios.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`. **Parámetros/body:** ninguno.

**Respuesta — 200 OK** (ejemplo ilustrativo)

```json
{
  "success": true,
  "data": [
    {
      "student_id": 1,
      "user_id": "8",
      "average_grade": null,
      "student_created_at": "2026-11-20T02:00:00.000Z",
      "name": "Ana",
      "surname": "García",
      "email": "ana@ejemplo.com",
      "username": "anagarcia",
      "country": "Argentina",
      "address": null,
      "telephone": null
    }
  ]
}
```

`student_id` identifica el perfil y `user_id` al usuario asociado. **Errores:** `401`, `403`, `500`.

### GET /api/admin/teachers

Lista los perfiles de profesores junto con los datos de sus usuarios.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`. **Parámetros/body:** ninguno.

**Respuesta — 200 OK** (ejemplo ilustrativo)

```json
{
  "success": true,
  "data": [
    {
      "teacher_id": 1,
      "user_id": "9",
      "teacher_created_at": "2026-11-20T02:00:00.000Z",
      "name": "Carlos",
      "surname": "Pérez",
      "email": "carlos@ejemplo.com",
      "username": "carlosperez",
      "country": "Argentina",
      "address": null,
      "telephone": null
    }
  ]
}
```

`teacher_id` identifica el perfil y `user_id` al usuario asociado. **Errores:** `401`, `403`, `500`.

### POST /api/admin/teachers

Crea un usuario con rol `Teacher` y su perfil en `teachers`. La operación utiliza una transacción y guarda la contraseña con bcrypt.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`. **Parámetros:** ninguno.

**Body — JSON**

```json
{
  "name": "Carlos",
  "surname": "Pérez",
  "email": "carlos.perez@ejemplo.com",
  "username": "carlosperez",
  "password": "ClaveSegura123",
  "country": "Argentina",
  "address": "Dirección opcional",
  "telephone": "3704000000"
}
```

**Obligatorios:** `name`, `surname`, `email`, `username`, `password`, `country`. **Opcionales:** `address`, `telephone`. El rol `Teacher` se asigna automáticamente; email y username deben ser únicos.

**Respuesta — 201 Created** (ejemplo ilustrativo)

```json
{
  "success": true,
  "message": "Profesor creado correctamente",
  "data": {
    "teacher_id": 1,
    "user_id": "9",
    "name": "Carlos",
    "surname": "Pérez",
    "email": "carlos.perez@ejemplo.com",
    "username": "carlosperez",
    "country": "Argentina",
    "address": "Dirección opcional",
    "telephone": "3704000000",
    "role": "Teacher"
  }
}
```

**Errores:** `400` campos obligatorios/datos inválidos; `401` JWT ausente o inválido; `403` rol no autorizado; `409` email o username duplicado; `500` error interno.

### PUT /api/admin/teachers/:id

Actualiza parcialmente los datos de un profesor. Los campos omitidos conservan su valor.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`. **Parámetro:** `id` numérico positivo correspondiente a `teacher_id` (ID del perfil, no `user_id`).

**Body — JSON de ejemplo**

```json
{
  "name": "Carlos Alberto",
  "surname": "Pérez",
  "address": "Nueva dirección 456",
  "telephone": "3704111111"
}
```

**Campos editables:** `name`, `surname`, `email`, `username`, `country`, `address`, `telephone`. `address` y `telephone` admiten `null` o cadena vacía para limpiar el dato. No permite cambiar la contraseña.

**Respuesta — 200 OK** (ejemplo ilustrativo)

```json
{
  "success": true,
  "message": "Profesor actualizado correctamente",
  "data": {
    "teacher_id": 1,
    "user_id": "9",
    "name": "Carlos Alberto",
    "surname": "Pérez",
    "email": "carlos.perez@ejemplo.com",
    "username": "carlosperez",
    "country": "Argentina",
    "address": "Nueva dirección 456",
    "telephone": "3704111111",
    "role": "Teacher"
  }
}
```

**Errores:** `400` ID/body/campos inválidos; `401` JWT ausente o inválido; `403` rol no autorizado; `404` profesor inexistente; `409` email o username utilizado por otro usuario; `500` error interno.

### DELETE /api/admin/teachers/:id

Elimina el perfil del profesor y su usuario asociado.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`. **Parámetro:** `id` numérico positivo correspondiente a `teacher_id`. **Body:** no requerido.

Antes de eliminar, verifica si el profesor está asignado a cursos en `course_teachers`. Si tiene asignaciones, bloquea la operación. Si no tiene, elimina dentro de una transacción los tokens de recuperación asociados, el perfil y el usuario.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Profesor y usuario asociado eliminados correctamente",
  "data": {
    "teacher_id": 1,
    "user_id": "9"
  }
}
```

**Respuesta — 409 Conflict**, si tiene cursos asignados:

```json
{
  "success": false,
  "message": "No se puede eliminar el profesor porque está asignado a uno o más cursos",
  "data": {
    "teacher_id": 1,
    "assigned_courses": 1
  }
}
```

**Otros errores:** `400` ID inválido; `401` JWT ausente o inválido; `403` rol no autorizado; `404` profesor inexistente; `409` otras restricciones de integridad referencial; `500` error interno.

**Pruebas de DELETE confirmadas:** eliminación exitosa (`200`) y bloqueo por asignación a cursos (`409`). Los demás errores son respuestas contempladas por el contrato, pero no se registran aquí como pruebas ejecutadas.

### GET /api/admin/administrators

Lista los perfiles de administradores junto con los datos de sus usuarios.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`. **Parámetros/body:** ninguno.

**Respuesta — 200 OK** (ejemplo ilustrativo)

```json
{
  "success": true,
  "data": [
    {
      "admin_id": 1,
      "user_id": "6",
      "admin_created_at": "2026-11-20T02:00:00.000Z",
      "name": "Administrador",
      "surname": "Prueba",
      "email": "admin.prueba@skillup.com",
      "username": "admin.prueba",
      "country": "Argentina",
      "address": null,
      "telephone": null
    }
  ]
}
```

`admin_id` identifica el perfil y `user_id` al usuario asociado. No se devuelve la contraseña.

**Errores:** `401` JWT ausente o inválido; `403` rol distinto de Administrator; `500` error interno.

### POST /api/admin/administrators

Crea un usuario con rol `Administrator` y su perfil en la tabla `admins`. La operación utiliza una transacción y almacena la contraseña con bcrypt.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`.

**Body — JSON**

```json
{
  "name": "Lucía",
  "surname": "Fernández",
  "email": "lucia.fernandez@ejemplo.com",
  "username": "luciafernandez",
  "password": "ClaveSegura123",
  "country": "Argentina",
  "address": "Dirección opcional",
  "telephone": "3704000000"
}
```

**Obligatorios:** `name`, `surname`, `email`, `username`, `password`, `country`.

**Opcionales:** `address`, `telephone`.

El rol `Administrator` se asigna automáticamente. El email y el username deben ser únicos.

**Respuesta — 201 Created** (ejemplo ilustrativo)

```json
{
  "success": true,
  "message": "Administrador creado correctamente",
  "data": {
    "admin_id": 2,
    "user_id": "11",
    "name": "Lucía",
    "surname": "Fernández",
    "email": "lucia.fernandez@ejemplo.com",
    "username": "luciafernandez",
    "country": "Argentina",
    "address": "Dirección opcional",
    "telephone": "3704000000",
    "role": "Administrator"
  }
}
```

**Errores:** `400` campos obligatorios faltantes o datos inválidos; `401` JWT ausente o inválido; `403` rol no autorizado; `409` email o username duplicado; `500` error interno.

### PUT /api/admin/administrators/:id

Actualiza parcialmente los datos de un administrador. Los campos omitidos conservan su valor.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`.

**Parámetro:** `id` numérico positivo correspondiente a `admin_id` (ID del perfil, no `user_id`).

**Body — JSON de ejemplo**

```json
{
  "name": "Lucía María",
  "address": "Nueva dirección 123",
  "telephone": "3704111111"
}
```

**Campos editables:** `name`, `surname`, `email`, `username`, `country`, `address`, `telephone`.

No permite cambiar la contraseña ni el rol. `address` y `telephone` admiten `null` o cadena vacía para limpiar el dato.

**Respuesta — 200 OK** (ejemplo ilustrativo)

```json
{
  "success": true,
  "message": "Administrador actualizado correctamente",
  "data": {
    "admin_id": 2,
    "user_id": "11",
    "name": "Lucía María",
    "surname": "Fernández",
    "email": "lucia.fernandez@ejemplo.com",
    "username": "luciafernandez",
    "country": "Argentina",
    "address": "Nueva dirección 123",
    "telephone": "3704111111",
    "role": "Administrator"
  }
}
```

**Errores:** `400` ID, body o campos inválidos; `401` JWT ausente o inválido; `403` rol no autorizado; `404` administrador inexistente; `409` email o username utilizado por otro usuario; `500` error interno.

### DELETE /api/admin/administrators/:id

Elimina el perfil del administrador y su usuario asociado.

**Autenticación:** JWT obligatorio. **Rol:** `Administrator`.

**Parámetro:** `id` numérico positivo correspondiente a `admin_id`. **Body:** no requerido.

Antes de eliminar, verifica que el administrador exista y aplica dos protecciones:

- No permite que un administrador elimine su propio usuario.
- No permite eliminar al último administrador registrado en la tabla `admins`.

Si la operación está permitida, elimina dentro de una transacción los tokens de recuperación asociados, el perfil y el usuario.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Administrador y usuario asociado eliminados correctamente",
  "data": {
    "admin_id": 2,
    "user_id": "11"
  }
}
```

**Errores posibles:**

- `400 Bad Request`: ID inválido.
- `401 Unauthorized`: JWT ausente o inválido.
- `403 Forbidden`: rol no autorizado.
- `404 Not Found`: administrador inexistente.
- `409 Conflict`: intento de autoeliminación, intento de eliminar al último administrador u otra restricción de integridad referencial.
- `500 Internal Server Error`: error interno.

**Pruebas de DELETE confirmadas:** eliminación de otro administrador cuando existían dos registros (`200 OK`), bloqueo de autoeliminación y acceso denegado para un usuario con rol `Student` (`403 Forbidden`). La protección específica del último administrador está implementada, pero no se realizó una prueba independiente.

## 10. Gestión de módulos y lecciones

El contenido de los cursos se organiza en módulos y lecciones. Los módulos pertenecen a un curso y las lecciones pertenecen a un módulo.

Los endpoints requieren autenticación JWT. El acceso se controla según el rol y la relación del usuario con el curso:

- **Administrator:** puede consultar, crear, actualizar y eliminar módulos y lecciones de cualquier curso.
- **Teacher:** puede consultar y gestionar módulos y lecciones únicamente de los cursos a los que está asignado.
- **Student:** puede consultar los módulos y las lecciones únicamente de los cursos en los que está inscripto. No puede crear, actualizar ni eliminar contenido.
- **Profesor no asignado:** no puede acceder ni modificar el contenido de un curso al que no está asignado.
- **Estudiante no inscripto:** no puede consultar el contenido de un curso en el que no está inscripto.
- **Usuario sin autenticación:** no puede acceder a estos endpoints.

### 10.1. Módulos

#### GET /api/courses/:courseId/modules

Obtiene los módulos de un curso, ordenados por posición.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`, `Student`.

**Parámetro:** `courseId`, identificador numérico positivo del curso.

**Permisos:** el administrador puede consultar cualquier curso; el profesor debe estar asignado y el estudiante debe estar inscripto.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 3,
      "course_id": 1,
      "title": "Fundamentos de Python",
      "description": "Módulo de introducción al lenguaje Python.",
      "position": 1
    }
  ]
}
```

Si el curso no tiene módulos, `data` es `[]`.

**Errores posibles:** `400` identificador inválido; `401` JWT ausente o inválido; `403` usuario sin permisos para acceder al curso; `404` curso inexistente; `500` error interno.

#### POST /api/courses/:courseId/modules

Crea un módulo dentro de un curso.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`.

**Permisos:** el administrador puede crear módulos en cualquier curso; el profesor solamente en cursos a los que está asignado.

**Body — JSON**

```json
{
  "title": "Fundamentos de Python",
  "description": "Módulo de introducción al lenguaje Python.",
  "position": 1
}
```

**Campos obligatorios:** `title` (texto no vacío) y `position` (entero positivo).

**Campo opcional:** `description` (texto o `null`).

**Respuesta — 201 Created**

```json
{
  "success": true,
  "message": "Módulo creado correctamente.",
  "data": {
    "id": 3,
    "course_id": 1,
    "title": "Fundamentos de Python",
    "description": "Módulo de introducción al lenguaje Python.",
    "position": 1
  }
}
```

**Errores posibles:** `400` datos inválidos; `401` JWT ausente o inválido; `403` rol sin permisos o profesor no asignado; `404` curso inexistente; `409` posición de módulo ya utilizada en el curso; `500` error interno.

#### PUT /api/modules/:id

Actualiza un módulo existente. Permite enviar solamente los campos que se desean modificar.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`.

**Parámetro:** `id`, identificador numérico positivo del módulo.

**Campos editables:** `title`, `description`, `position`.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Módulo actualizado correctamente.",
  "data": {
    "id": 3,
    "course_id": 1,
    "title": "Introducción a Python",
    "description": "Contenido inicial del curso.",
    "position": 1
  }
}
```

**Errores posibles:** `400` ID o datos inválidos, o body vacío; `401` JWT ausente o inválido; `403` rol sin permisos o profesor no asignado; `404` módulo inexistente; `409` posición duplicada; `500` error interno.

#### DELETE /api/modules/:id

Elimina un módulo que no tenga lecciones asociadas.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`.

**Parámetro:** `id`, identificador numérico positivo del módulo.  
**Body:** no requerido.

Antes de eliminar, el backend verifica que el módulo no tenga lecciones asociadas.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Módulo eliminado correctamente."
}
```

**Errores posibles:** `400` ID inválido; `401` JWT ausente o inválido; `403` rol sin permisos o profesor no asignado; `404` módulo inexistente; `409` el módulo tiene lecciones asociadas; `500` error interno.

### 10.2. Lecciones

#### GET /api/modules/:moduleId/lessons

Obtiene las lecciones de un módulo, ordenadas por posición.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`, `Student`.

**Parámetro:** `moduleId`, identificador numérico positivo del módulo.

**Permisos:** el administrador puede consultar cualquier módulo; el profesor debe estar asignado al curso del módulo y el estudiante debe estar inscripto en ese curso.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "data": [
    {
      "id": 4,
      "module_id": 3,
      "title": "Instalación y ejecución",
      "content": "Descarga Python desde su sitio oficial, crea un archivo con extensión .py y ejecútalo desde la terminal (python archivo.py)",
      "media_url": null,
      "duration_minutes": 30,
      "position": 2,
      "completed": true,
      "completed_at": "2026-12-09T00:02:17.045Z"
    }
  ]
}
```

Si el módulo no tiene lecciones, `data` es `[]`.

Información de progreso para estudiantes:
- completed: indica si el estudiante autenticado completó la lección. Es un booleano.
- completed_at: fecha y hora en que se completó la lección, en formato ISO 8601. Es null cuando todavía está pendiente.
- Si la lección no tiene un registro de progreso, completed devuelve false y completed_at devuelve null.
- El progreso corresponde exclusivamente al estudiante autenticado, identificado mediante el JWT.
- Los administradores y profesores reciben el listado habitual de lecciones, sin los campos de progreso personal.

Nota: la respuesta de ejemplo corresponde a una lección que ya fue completada. Si todavía está pendiente, los dos campos de progreso tendrán los valores indicados anteriormente.

**Errores posibles:** `400` identificador inválido; `401` JWT ausente o inválido; `403` usuario sin permisos para acceder al módulo; `404` módulo inexistente; `500` error interno.

#### POST /api/lessons/:id/complete

Marca una lección como completada por el estudiante autenticado.

**Autenticación:** JWT obligatorio.

**Rol:** `Student`.

**Parámetro:** `id`, identificador numérico positivo de la lección.

**Body:** no requerido.

**Encabezado:**

```http
Authorization: Bearer <token>
```

El backend obtiene el identificador del estudiante desde el JWT y verifica que esté inscripto en el curso al que pertenece la lección.

Si la inscripción existe, registra la finalización en `lesson_progress`. Si la lección ya estaba completada, conserva su fecha original y no genera registros duplicados.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Lección completada correctamente.",
  "data": {
    "enrollment_id": 4,
    "lesson_id": 4,
    "completed": true,
    "completed_at": "2026-12-09T00:02:17.045Z"
  }
}
```

**Errores posibles:**

- `400 Bad Request`: identificador de lección inválido.
- `401 Unauthorized`: JWT ausente, inválido o expirado.
- `403 Forbidden`: el usuario no tiene rol Student o no está inscripto en el curso.
- `404 Not Found`: lección inexistente.
- `500 Internal Server Error`: error interno al registrar el progreso.

#### POST /api/modules/:moduleId/lessons

Crea una lección dentro de un módulo.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`.

**Permisos:** el administrador puede crear lecciones en cualquier módulo; el profesor solamente en módulos de cursos a los que está asignado.

**Body — JSON**

```json
{
  "title": "¿Qué es Python?",
  "content": "Python es un lenguaje de programación interpretado, de alto nivel y de propósito general.",
  "media_url": null,
  "duration_minutes": 15,
  "position": 1
}
```

**Campos obligatorios:** `title` (texto no vacío), `content` (texto no vacío) y `position` (entero positivo).

**Campos opcionales:** `media_url` (URL o `null`) y `duration_minutes` (entero positivo o `null`).

**Respuesta — 201 Created**

```json
{
  "success": true,
  "message": "Lección creada correctamente.",
  "data": {
    "id": 1,
    "module_id": 3,
    "title": "¿Qué es Python?",
    "content": "Python es un lenguaje de programación interpretado, de alto nivel y de propósito general.",
    "media_url": null,
    "duration_minutes": 15,
    "position": 1
  }
}
```

**Errores posibles:** `400` datos inválidos; `401` JWT ausente o inválido; `403` rol sin permisos o profesor no asignado; `404` módulo inexistente; `409` posición de lección ya utilizada en el módulo; `500` error interno.

#### PUT /api/lessons/:id

Actualiza una lección existente. Permite enviar solamente los campos que se desean modificar.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`.

**Parámetro:** `id`, identificador numérico positivo de la lección.

**Campos editables:** `title`, `content`, `media_url`, `duration_minutes`, `position`.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Lección actualizada correctamente.",
  "data": {
    "id": 1,
    "module_id": 3,
    "title": "Concepto: ¿Qué es Python?",
    "content": "Python es un lenguaje de programación interpretado, de alto nivel y de propósito general.",
    "media_url": null,
    "duration_minutes": 15,
    "position": 1
  }
}
```

**Errores posibles:** `400` ID o datos inválidos, o body vacío; `401` JWT ausente o inválido; `403` rol sin permisos o profesor no asignado; `404` lección inexistente; `409` posición duplicada; `500` error interno.

#### DELETE /api/lessons/:id

Elimina una lección.

**Autenticación:** JWT obligatorio.  
**Roles:** `Administrator`, `Teacher`.

**Parámetro:** `id`, identificador numérico positivo de la lección.  
**Body:** no requerido.

El backend verifica si existen registros de progreso asociados a la lección antes de eliminarla.

**Respuesta — 200 OK**

```json
{
  "success": true,
  "message": "Lección eliminada correctamente."
}
```

**Errores posibles:** `400` ID inválido; `401` JWT ausente o inválido; `403` rol sin permisos o profesor no asignado; `404` lección inexistente; `409` existen registros de progreso asociados; `500` error interno.

**Nota sobre las restricciones de eliminación:** las protecciones para módulos con lecciones y lecciones con registros de progreso están implementadas. Sus pruebas específicas quedan pendientes.

---

## 11. Integración con frontend

El frontend utiliza **React y Vite**. Durante el desarrollo local, las peticiones pueden dirigirse a `http://localhost:3001` o utilizar el proxy `/api` configurado en Vite.

### Endpoints disponibles

| Método | Endpoint                            | Acceso                                             | Uso                                            |
| ------ | ----------------------------------- | -------------------------------------------------- | ---------------------------------------------- |
| GET    | `/health`                           | Público                                            | Estado del servidor                            |
| POST   | `/api/auth/register`                | Público                                            | Registro de estudiantes                        |
| POST   | `/api/auth/login`                   | Público                                            | Inicio de sesión                               |
| GET    | `/api/courses`  | Público / autenticación opcional  | Listar cursos según el rol y el contenido disponible   |
| GET    | `/api/courses/:id` | Público / autenticación opcional  | Consultar un curso según el rol y el contenido disponible   |
| POST   | `/api/courses`                      | Administrator                                      | Crear curso                                    |
| PUT    | `/api/courses/:id`                  | Administrator                                      | Editar curso                                   |
| DELETE | `/api/courses/:id`                  | Administrator                                      | Eliminar curso                                 |
| GET    | `/api/categories`                   | Público                                            | Opciones de categorías                         |
| GET    | `/api/levels`                       | Público                                            | Opciones de niveles                            |
| POST   | `/api/enrollments`                  | Student                                            | Inscribirse en un curso                        |
| GET    | `/api/enrollments/me`               | Student                                            | Consultar mis inscripciones                    |
| GET    | `/api/dashboard`                    | Student                                            | Dashboard del estudiante                       |
| GET    | `/api/admin/users`                  | Administrator                                      | Listado general de usuarios                    |
| GET    | `/api/admin/students`               | Administrator                                      | Listado de estudiantes                         |
| GET    | `/api/admin/teachers`               | Administrator                                      | Listado de profesores                          |
| POST   | `/api/admin/teachers`               | Administrator                                      | Crear profesor                                 |
| PUT    | `/api/admin/teachers/:id`           | Administrator                                      | Editar profesor                                |
| DELETE | `/api/admin/teachers/:id`           | Administrator                                      | Eliminar profesor si no tiene cursos asignados |
| GET    | `/api/admin/administrators`         | Administrator                                      | Listado de administradores                     |
| POST   | `/api/admin/administrators`         | Administrator                                      | Crear administrador                            |
| PUT    | `/api/admin/administrators/:id`     | Administrator                                      | Editar administrador                           |
| DELETE | `/api/admin/administrators/:id`     | Administrator                                      | Eliminar administrador con protecciones        |
| GET    | `/api/courses/:courseId/modules`    | Administrator, Teacher asignado, Student inscripto | Listar módulos de un curso                     |
| POST   | `/api/courses/:courseId/modules`    | Administrator, Teacher asignado                    | Crear módulo                                   |
| PUT    | `/api/modules/:id`                  | Administrator, Teacher asignado                    | Editar módulo                                  |
| DELETE | `/api/modules/:id`                  | Administrator, Teacher asignado                    | Eliminar módulo                                |
| GET    | `/api/modules/:moduleId/lessons`    | Administrator, Teacher asignado, Student inscripto | Listar lecciones de un módulo                  |
| POST   | `/api/modules/:moduleId/lessons`    | Administrator, Teacher asignado                    | Crear lección                                  |
| PUT    | `/api/lessons/:id`                  | Administrator, Teacher asignado                    | Editar lección                                 |
| DELETE | `/api/lessons/:id`                  | Administrator, Teacher asignado                    | Eliminar lección                               |
| GET    | `/api/admin/statistics`             | Administrator                                      | Obtener estadísticas generales                 |
| GET    | `/api/profile`                      | Administrator, Teacher, Student                    | Consultar mi perfil                            |
| PUT | `/api/profile` | Administrator, Teacher, Student | Actualizar datos personales, imagen o contraseña |
| GET    | `/uploads/profile-images/:filename` | Público Visualizar una imagen de perfil            |
| POST	| `/api/lessons/:id/complete` |	Student	Marcar una lección como completada |

### Consideraciones de integración

- Para peticiones con JSON, enviar `Content-Type: application/json`.
- Tras el login, enviar el JWT en las rutas protegidas.
- Las rutas administrativas deben restringirse en la interfaz, pero la autorización efectiva se realiza en el backend.
- Los formularios de cursos deben consultar `/api/categories` y `/api/levels` y enviar los IDs seleccionados mediante `category_id` y `level_id`.
- El frontend envía únicamente `course_id` para inscribirse; el backend determina `user_id` desde el JWT.
- La vista «Mis cursos» puede consumir `GET /api/enrollments/me`.
- Las rutas administrativas requieren un JWT con rol `Administrator`.
- En `PUT` y `DELETE /api/admin/teachers/:id`, `:id` es `teacher_id`, no `user_id`.
- El alta de profesores requiere `name`, `surname`, `email`, `username`, `password` y `country`; `address` y `telephone` son opcionales.
- La edición de profesores es parcial y no cambia la contraseña. Para limpiar `address` o `telephone`, enviar `null` o una cadena vacía.
- No se puede eliminar un profesor que esté asignado a cursos: la API responde `409 Conflict`.
- Las rutas de administración de administradores requieren un JWT con rol `Administrator`.
- En `PUT` y `DELETE /api/admin/administrators/:id`, `:id` es `admin_id`, no `user_id`.
- El alta de administradores requiere `name`, `surname`, `email`, `username`, `password` y `country`; `address` y `telephone` son opcionales.
- La edición de administradores es parcial y no permite cambiar la contraseña ni el rol.
- No se permite eliminar el propio usuario administrador ni eliminar al último administrador registrado.
- Para consultar módulos y lecciones, el estudiante debe estar inscripto en el curso correspondiente.
- Los profesores solamente pueden gestionar el contenido de los cursos que tienen asignados.
- Los administradores pueden gestionar el contenido de cualquier curso.
- Los estudiantes tienen acceso de solo lectura a los módulos y las lecciones.
- Los endpoints de módulos y lecciones requieren JWT; el catálogo y el detalle general de cursos continúan siendo públicos.
- El perfil se consulta mediante GET /api/profile, utilizando el JWT del usuario autenticado.
- La actualización se realiza mediante PUT /api/profile con multipart/form-data.
- El campo profile_image permite subir una imagen JPG, JPEG, PNG o WEBP de hasta 2 MB.
- Para eliminar la imagen actual, enviar remove_profile_image=true.
- El backend devuelve profile_image_url como ruta relativa. El frontend debe combinarla con la URL base del backend para mostrar la imagen.
- Si profile_image_url es null, el frontend debe mostrar una imagen predeterminada.
- El usuario no puede modificar su rol ni acceder al perfil de otro usuario mediante estos endpoints.
- La vista startCourse debe consultar /api/modules/:moduleId/lessons para obtener las lecciones y el estado de progreso del estudiante.
- El campo completed permite identificar las lecciones pendientes y completadas.
- Para completar una lección, el frontend debe enviar POST /api/lessons/:id/complete con el JWT del estudiante. No necesita enviar user_id ni un body.
- Después de completar una lección, el frontend puede volver a consultar el listado de lecciones y /api/dashboard para actualizar el estado y el porcentaje de progreso.
- El catálogo y el detalle general de cursos admiten consultas sin JWT. Cuando el usuario está autenticado, la API utiliza su rol para determinar qué cursos puede visualizar.
- Los visitantes y estudiantes solamente visualizan cursos que tengan al menos una lección dentro de alguno de sus módulos.
- Los profesores y administradores pueden visualizar todos los cursos, incluso aquellos que todavía no tienen contenido.
- El backend también valida que un curso tenga contenido antes de registrar una inscripción. Esta validación se aplica aunque se intente realizar la inscripción directamente mediante la API.

---

## 12. Estado de implementación

| Endpoint                                | Estado                 |
| --------------------------------------- | ---------------------- |
| GET `/health`                           | Implementado           |
| POST `/api/auth/register`               | Implementado y probado |
| POST `/api/auth/login`                  | Implementado y probado |
| GET `/api/courses`                      | Implementado y probado |
| GET `/api/courses/:id`                  | Implementado y probado |
| POST `/api/courses`                     | Implementado y probado |
| PUT `/api/courses/:id`                  | Implementado y probado |
| DELETE `/api/courses/:id`               | Implementado y probado |
| GET `/api/categories`                   | Implementado y probado |
| GET `/api/levels`                       | Implementado y probado |
| POST `/api/enrollments`                 | Implementado y probado |
| GET `/api/enrollments/me`               | Implementado y probado |
| GET `/api/dashboard`                    | Implementado y probado |
| GET `/api/admin/users`                  | Implementado y probado |
| GET `/api/admin/students`               | Implementado y probado |
| GET `/api/admin/teachers`               | Implementado y probado |
| POST `/api/admin/teachers`              | Implementado y probado |
| PUT `/api/admin/teachers/:id`           | Implementado y probado |
| DELETE `/api/admin/teachers/:id`        | Implementado y probado |
| GET `/api/admin/administrators`         | Implementado y probado |
| POST `/api/admin/administrators`        | Implementado y probado |
| PUT `/api/admin/administrators/:id`     | Implementado y probado |
| DELETE `/api/admin/administrators/:id`  | Implementado y probado |
| GET `/api/courses/:courseId/modules`    | Implementado y probado |
| POST `/api/courses/:courseId/modules`   | Implementado y probado |
| PUT `/api/modules/:id`                  | Implementado y probado |
| DELETE `/api/modules/:id`               | Implementado y probado |
| GET `/api/modules/:moduleId/lessons`    | Implementado y probado |
| POST `/api/modules/:moduleId/lessons`   | Implementado y probado |
| PUT `/api/lessons/:id`                  | Implementado y probado |
| DELETE `/api/lessons/:id`               | Implementado y probado |
| GET `/api/admin/statistics`             | Implementado y probado |
| GET `/api/profile`                      | Implementado y probado |
| PUT `/api/profile`                      | Implementado y probado |
| GET `/uploads/profile-images/:filename` | Implementado y probado |
| POST `/api/lessons/:id/complete` |	Implementado y probado |

### Pruebas realizadas con Postman

- Registro de usuarios y validación de duplicados.
- Login con credenciales válidas e inválidas.
- Generación y expiración de JWT.
- Acceso permitido para administradores y denegado para estudiantes en rutas administrativas.
- Consulta de cursos desde PostgreSQL.
- Creación, actualización y eliminación de cursos.
- Consulta de categorías (5 registros) y niveles (3 registros).
- Inscripción de estudiante a curso existente: `201 Created`.
- Inscripción repetida al mismo curso: `409 Conflict`.
- Curso inexistente: `404 Not Found`.
- Identificador de curso inválido: `400 Bad Request`.
- Inscripción sin JWT: `401 Unauthorized`.
- Inscripción con JWT de administrador: `403 Forbidden`.
- Consulta de inscripciones propias: `200 OK`.
- Consulta del dashboard con JWT válido de estudiante: `200 OK`.
- Consulta del dashboard de estudiante sin inscripciones: `200 OK`, lista vacía.
- Consulta del dashboard sin JWT: `401 Unauthorized`.
- Acceso al dashboard con JWT de Administrator: `403 Forbidden`.
- Acceso al dashboard con JWT de Teacher: `403 Forbidden`.
- Listado administrativo de usuarios con JWT de Administrator: `200 OK`, sin exponer contraseñas.
- Acceso a `GET /api/admin/users` con JWT de Student: `403 Forbidden`.
- Listado administrativo de estudiantes: `200 OK`.
- Listado administrativo de profesores: `200 OK`.
- Alta de profesor: `201 Created`.
- Alta de profesor con campos obligatorios faltantes: `400 Bad Request`.
- Alta de profesor con email o username duplicado: `409 Conflict`.
- Alta de profesor sin JWT o con JWT inválido: `401 Unauthorized`.
- Alta de profesor con JWT de un rol distinto de Administrator: `403 Forbidden`.
- Actualización completa y parcial de profesor: `200 OK`.
- Actualización con ID inexistente: `404 Not Found`.
- Actualización con ID inválido, body vacío, campo no permitido o campo obligatorio vacío: `400 Bad Request`.
- Actualización con email o username utilizado por otro usuario: `409 Conflict`.
- Actualización sin JWT o con JWT inválido: `401 Unauthorized`.
- Actualización con JWT de un rol distinto de Administrator: `403 Forbidden`.
- Eliminación de profesor sin asignaciones a cursos: `200 OK`.
- Intento de eliminar un profesor asignado a un curso: `409 Conflict`.
- Listado administrativo de administradores: `200 OK`.
- Alta de administrador: `201 Created`.
- Alta de administrador con campos obligatorios faltantes: `400 Bad Request`.
- Alta de administrador con email o username duplicado: `409 Conflict`.
- Alta de administrador sin JWT o con JWT inválido: `401 Unauthorized`.
- Alta de administrador con JWT de un rol distinto de Administrator: `403 Forbidden`.
- Actualización parcial de administrador: `200 OK`.
- Actualización con ID inexistente: `404 Not Found`.
- Actualización con ID inválido, body vacío, campo no permitido o campo obligatorio vacío: `400 Bad Request`.
- Actualización con email o username utilizado por otro usuario: `409 Conflict`.
- Actualización sin JWT o con JWT inválido: `401 Unauthorized`.
- Actualización con JWT de un rol distinto de Administrator: `403 Forbidden`.
- Eliminación de otro administrador cuando existían dos registros: `200 OK`.
- Intento de autoeliminación: bloqueado.
- Eliminación con JWT de Student: `403 Forbidden`.
- Consulta de módulos por administrador, profesor asignado y estudiante inscripto: `200 OK`.
- Creación de módulos por administrador y profesor asignado; creación denegada para estudiante: `403 Forbidden`.
- Actualización y eliminación de módulos por administrador y profesor asignado; operaciones denegadas para estudiante: `403 Forbidden`.
- Acceso a módulos denegado para profesor no asignado y estudiante no inscripto: `403 Forbidden`.
- Consulta de lecciones por administrador, profesor asignado y estudiante inscripto: `200 OK`.
- Creación de lecciones por administrador y profesor asignado; creación denegada para estudiante: `403 Forbidden`.
- Actualización y eliminación de lecciones por administrador y profesor asignado; operaciones denegadas para estudiante: `403 Forbidden`.
- Acceso a lecciones denegado para profesor no asignado y estudiante no inscripto: `403 Forbidden`.
- Consulta del perfil con JWT válido.
- Consulta del perfil sin JWT.
- Actualización de datos personales.
- Actualización con email duplicado: 409 Conflict.
- Intento de modificar el rol: rechazado.
- Subida de imagen de perfil.
- Reemplazo de imagen existente y eliminación de la anterior.
- Eliminación de imagen mediante remove_profile_image=true.
- Acceso a la imagen mediante su URL pública.
- Cambio de contraseña con contraseña actual válida: 200 OK.
- Inicio de sesión con la nueva contraseña después del cambio: 200 OK.
- Completar una lección con un estudiante inscripto: `200 OK`.
- Repetir la solicitud de finalización: `200 OK`, conservando la fecha original y sin duplicar registros.
- Intentar completar una lección sin estar inscripto en el curso: `403 Forbidden`.
- Intentar completar una lección inexistente: `404 Not Found`.
- Consultar las lecciones de un módulo como estudiante: `200 OK`, incluyendo `completed` y `completed_at`.
- Consultar el dashboard después de completar una lección: progreso actualizado correctamente.
- Consulta del catálogo sin JWT: solamente cursos con contenido disponible.
- Consulta del detalle de un curso sin JWT: acceso permitido para cursos con contenido.
- Consulta de un curso sin contenido como visitante: `404 Not Found`.
- Consulta del catálogo con JWT de Student: solamente cursos con contenido disponible.
- Consulta del catálogo con JWT de Teacher: todos los cursos, incluidos los vacíos.
- Consulta del catálogo con JWT de Administrator: todos los cursos, incluidos los vacíos.
- Intento de inscripción en un curso sin contenido: `409 Conflict`.
- Inscripción en un curso con contenido: `201 Created`.
- Intento de inscripción duplicada: `409 Conflict`.


**Prueba adicional recomendada:** verificar `DELETE /api/courses/:id` sobre un curso que ya tenga inscripciones para confirmar `409 Conflict`. No se registra como probada hasta ejecutarla.

### Tecnologías utilizadas

Node.js, Express, PostgreSQL, Sequelize, bcryptjs, jsonwebtoken, dotenv y Postman.

## 13. Funcionalidades pendientes de implementación

Esta sección separa las funcionalidades que todavía no se implementaron de los endpoints disponibles y probados.

- **Panel del profesor:** consulta de cursos asignados, estudiantes inscriptos y estadísticas de sus cursos.
- **Ofertas laborales:** listado y detalle de ofertas, y operaciones administrativas para gestionarlas. Se dejó esta funcionalidad para una etapa posterior.

Antes de integrar estos módulos, se deben definir sus contratos, permisos, validaciones y pruebas de Postman. No se agregan rutas tentativas para evitar que el frontend consuma endpoints que todavía no existen.

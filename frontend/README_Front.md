# Frontend — SkillUp Campus

Aplicación web de SkillUp Campus construida con **React, Vite y React Router**. El frontend consume los endpoints REST de Express y aplica los lineamientos de Marketing, Diseño Gráfico y UX/UI entregados en el material de las semanas 1 a 6.

## Requisitos

- Node.js **22.22.0 o superior** (según el campo `engines` del proyecto y las dependencias incluidas).
- npm.
- Backend iniciado en `http://localhost:3001` y conectado a PostgreSQL.

## Instalación y desarrollo

Desde una terminal, ubicarse en esta carpeta (`frontend/`) y ejecutar:

```bash
npm install
npm run dev
```

Abrir la URL informada por Vite (por defecto, `http://localhost:5173`). Durante el desarrollo, Vite redirige automáticamente las solicitudes `/api` al backend en `http://localhost:3001`.

## Compilación

```bash
npm run build
npm run preview
```

## Endpoints utilizados por estas vistas

| Acción | Endpoint | Requiere JWT |
| --- | --- | --- |
| Iniciar sesión | `POST /api/auth/login` | No |
| Registrar estudiante | `POST /api/auth/register` | No |
| Listar cursos | `GET /api/courses` | No |
| Consultar curso | `GET /api/courses/:id` | No |
| Listar categorías | `GET /api/categories` | No |
| Listar niveles | `GET /api/levels` | No |
| Inscribirse a un curso | `POST /api/enrollments` | Sí, rol `Student` |
| Consultar mis inscripciones | `GET /api/enrollments/me` | Sí, rol `Student` |
| Consultar dashboard del estudiante | `GET /api/dashboard` | Sí, rol `Student` |
| Consultar módulos del curso | `GET /api/courses/:courseId/modules` | Sí, estudiante inscripto / docente asignado / admin |
| Consultar lecciones y progreso | `GET /api/modules/:moduleId/lessons` | Sí, estudiante inscripto / docente asignado / admin |
| Completar una lección | `POST /api/lessons/:id/complete` | Sí, rol `Student` |
| Consultar perfil propio | `GET /api/profile` | Sí, cualquier rol autenticado |
| Actualizar datos/foto del perfil | `PUT /api/profile` (`multipart/form-data`) | Sí, cualquier rol autenticado |
| Cambiar contraseña | `PUT /api/profile` (JSON con `currentPassword` y `newPassword`) | Sí, cualquier rol autenticado |
| Crear curso | `POST /api/courses` | Sí, rol `Administrator` |
| Editar curso | `PUT /api/courses/:id` | Sí, rol `Administrator` |
| Eliminar curso | `DELETE /api/courses/:id` | Sí, rol `Administrator` |

El login guarda el JWT y los datos básicos del usuario en `localStorage`, respetando la expiración devuelta por la API. Las operaciones de administración envían `Authorization: Bearer <token>`. El registro crea estudiantes mediante la API, pero no inicia sesión automáticamente porque la respuesta no devuelve JWT.

## Rutas principales

| Ruta | Pantalla / acceso |
| --- | --- |
| `/` | Landing Page: copy de Marketing, beneficios y cursos destacados cargados desde la API |
| `/login` | Inicio de sesión con copy transaccional y mensajes amigables |
| `/register` | Registro de estudiantes con validaciones y mensajes amigables |
| `/lostPassword` | Información de estado; no hay endpoint de recuperación de contraseña |
| `/courses` | Catálogo público consultado desde la API |
| `/courses/:id` | Detalle público del curso; permite inscribirse a estudiantes autenticados |
| `/dashboard` | Panel del estudiante con inscripciones, módulos, métricas y progreso; requiere rol `Student` |
| `/courses/:courseId/start` | Reproductor secuencial de lecciones; requiere rol `Student` y estar inscripto en el curso |
| `/profile` | Consulta y edición de datos personales, foto y contraseña; requiere sesión |
| `/controlPanelAdmin` | Administración de cursos; requiere rol `Administrator` |
| `/createCourse` | Alta de curso; requiere rol `Administrator` |
| `/editCourse/:id` | Edición de curso; requiere rol `Administrator` |

El Header/Navbar y el Footer se renderizan globalmente mediante `AppLayout`, por lo que aparecen en todas las vistas.

## Sistema de diseño y UX/UI

La implementación toma como referencia el UI Kit actualizado, el layout grid, los wireframes y el prototipo de alta fidelidad incluidos en `Semana 2/Diseño_UX-UI/Prototipo landing.png` y el documento de Marketing/Diseño más reciente:

- Grilla desktop de 12 columnas, 80 px de margen lateral a 1440 px y 20 px de gutter.
- Baseline grid y escala de espaciado en incrementos de 10 px.
- Roboto como tipografía principal.
- Escalas de tokens para Primary (azul), Secondary (naranja), Tertiary (violeta), Caution (amarillo), Info (cyan), Error (rojo), Success y Surface, definidas como variables CSS.
- Botones Primary y Secondary (rellenos y outline) con estados Default, Hover, Active, Disabled y Focus según el handoff actualizado.
- Header, anuncio superior, Landing, formularios de Login/Registro, tarjetas y Footer ajustados al prototipo.
- Todo el CSS activo está centralizado en `src/styles/skillup-styles.css`, importado desde `src/main.jsx`. Los otros CSS permanecen sin uso y no se deben importar en paralelo.

## Organización de recursos

Los archivos visuales importados por React viven en `src/assets/`:

```text
src/assets/
├── brand/          # Logotipos oficiales para fondos claros y oscuros
├── banners/        # SVG de marca/banner entregado por Diseño
├── certificates/   # PDF de certificado de referencia
├── courses/        # Recursos geométricos de las cuatro miniaturas de curso
├── testimonials/  # Emblema, logotipo y piezas visuales del prototipo de reseñas
└── icons/
    ├── alerts/     # Íconos provisionales de éxito, error, advertencia e información
    └── navigation/ # SVG de Inicio, Mis cursos, Perfil y Certificados
```

Los recursos gráficos se copiaron desde las carpetas de Diseño Gráfico y UX/UI. Las miniaturas usan las formas originales junto con los datos que devuelve PostgreSQL; no se reemplazan los precios de la API por valores impresos en las láminas.

Los textos aprobados por Marketing se encuentran en `src/content/marketingCopy.js`. La plantilla de correo de bienvenida está en `src/content/welcome-email.md`; queda como material de contenido y **no se envía desde el frontend**, porque no hay integración de correo en los endpoints usados por esta tarea.

## Estados, mensajes y carga (Semana 4)

- Los formularios de Login y Registro usan validaciones de campos, email y longitud mínima de contraseña.
- Los errores de la API se traducen a los mensajes amigables de Marketing desde `src/utils/apiMessages.js`.
- Crear, editar y eliminar cursos muestran feedback de resultado y errores contextualizados.
- Los botones de envío se deshabilitan durante la solicitud y muestran `LoadingSpinner` para evitar envíos repetidos.
- Los íconos SVG de éxito, error, advertencia e información se importan desde `src/assets/icons/alerts/`. El GIF definitivo de carga continúa pendiente según el documento; mientras tanto se usa un spinner CSS accesible, que puede reemplazarse sin cambiar los formularios ni sus estados.



## Inscripciones y Dashboard (Semana 5)

- `src/api/enrollments.js` implementa `POST /api/enrollments` y `GET /api/enrollments/me`.
- `POST /api/enrollments` envía únicamente `{ course_id }`; el frontend nunca envía `user_id`, porque el backend lo obtiene del JWT.
- El detalle de curso permite inscribirse a usuarios con rol `Student`, verifica previamente si ya existe una inscripción y muestra estados de carga, éxito y error. Los visitantes pueden iniciar sesión y volver al detalle del curso; docentes y administradores reciben un aviso de que la inscripción es exclusiva para estudiantes.
- `src/api/dashboard.js` consume `GET /api/dashboard` para recuperar las métricas y el progreso académico.
- `/dashboard` usa `GET /api/enrollments/me` como fuente de las tarjetas de cursos y combina esos datos con el progreso devuelto por `GET /api/dashboard`.
- El Empty State del Dashboard utiliza la ilustración `src/assets/illustrations/ilustracion_de_Estado_Vacio.svg`, el microcopy aprobado por Marketing y un acceso al catálogo.
- Si el servidor responde `401` a una petición autenticada, `api/client.js` notifica a `AuthContext`, se elimina la sesión rechazada y `ProtectedRoute` redirige a Login. La sesión también se cierra al alcanzar la expiración almacenada.
- El Dashboard está protegido exclusivamente para `Student`, de acuerdo con los permisos del endpoint.
- Las respuestas de cursos, inscripciones y dashboard normalizan `level` para que el resto del frontend reciba texto y no intente renderizar objetos React.
- La carga se indica mediante `LoadingSpinner`; no se muestra una pantalla vacía mientras esperan las peticiones.

### Estados vacíos existentes

- Catálogo (`/courses`): ya contempla el caso en que `GET /api/courses` devuelve `data: []`.
- Administración (`/controlPanelAdmin`): ya contempla el caso en que no hay cursos publicados.
- Dashboard (`/dashboard`): implementa el Empty State de Semana 5 para `GET /api/enrollments/me` vacío.

## Límites respetados

- El diseño de testimonios queda preparado, pero no se inventan reseñas de alumnos: no hay endpoint de reseñas disponible para alimentar esa sección.
- No se inventan descuentos ni precios. Los precios visibles provienen de la API.
- El PDF disponible es un certificado de muestra con datos ilustrativos y se ofrece únicamente para probar el modal/descarga del prototipo; no es un certificado personalizado ni una emisión oficial del usuario.
- La recuperación de contraseña muestra un estado informativo porque no hay endpoint de recuperación.
- Los íconos de navegación de estudiante quedan almacenados en `src/assets/icons/navigation/`; las vistas de Mis cursos y Certificados no se implementan como funcionalidades nuevas en esta entrega.
- No se modificó el backend.

## Landing y contenido visual

El hero usa la ilustración SVG local entregada por Diseño. Los beneficios usan íconos SVG dibujados en el componente porque el ZIP contiene la referencia visual, pero no archivos SVG individuales de esos tres íconos. Los cursos usan `imageUrl` de la API cuando existe; si no, se muestra el arte geométrico local entregado por Diseño o un fallback gráfico. El anuncio superior reproduce el texto promocional del prototipo; los precios y descuentos de las tarjetas no se inventan y los importes siguen viniendo de la API.

## Administración, profesores y contenido (Semana 6)

La administración consume los endpoints protegidos de `/api/admin` y todas las peticiones envían el JWT del administrador:

- `GET /api/admin/users`: listado general de usuarios y rol asignado (solo consulta).
- `GET /api/admin/students`: listado de perfiles de estudiantes (solo consulta; el backend no ofrece CRUD de estudiantes).
- `GET /api/admin/teachers`, `POST /api/admin/teachers`, `PUT /api/admin/teachers/:id` y `DELETE /api/admin/teachers/:id`: gestión de profesores. El identificador de la ruta es `teacher_id`, no `user_id`.
- `GET /api/admin/administrators`, `POST /api/admin/administrators`, `PUT /api/admin/administrators/:id` y `DELETE /api/admin/administrators/:id`: gestión de administradores. El identificador de la ruta es `admin_id`, no `user_id`.
- La edición de perfiles no cambia contraseñas ni roles. La creación asigna automáticamente el rol correspondiente desde el backend.
- La interfaz confirma las eliminaciones y explica los conflictos: profesores asignados a cursos, autoeliminación de administradores y protección del último administrador.

La sección `src/components/admin/AdminSectionNav.jsx` unifica la navegación administrativa. Las vistas de `users`, `students`, `teachers` y `admins` se protegen para `Administrator`.

### Módulos y lecciones

`src/api/modules.js` y `src/api/lessons.js` integran el contenido de cursos:

- `GET` y `POST /api/courses/:courseId/modules`.
- `PUT` y `DELETE /api/modules/:id`.
- `GET` y `POST /api/modules/:moduleId/lessons`.
- `PUT` y `DELETE /api/lessons/:id`.

La ruta `/courses/:courseId/content` queda destinada a la gestión de módulos y lecciones para administradores y docentes asignados. Si un estudiante abre esa ruta, se lo redirige a `/courses/:courseId/start`, que presenta el recorrido secuencial de aprendizaje. Administradores y docentes asignados pueden crear, editar y eliminar módulos y lecciones; los conflictos `409` se explican sin eliminar elementos de la interfaz.

El panel docente utiliza el catálogo público como punto de entrada porque la API actual no incluye un endpoint para listar exclusivamente los cursos asignados al profesor. El servidor comprueba la asignación al intentar abrir el contenido y devuelve `403` para cursos no asignados.

### Rutas agregadas o ampliadas

| Ruta | Acceso |
| --- | --- |
| `/users` | Administrator |
| `/students` | Administrator |
| `/teachers` | Administrator |
| `/createTeacher` | Administrator |
| `/editTeacher/:id` | Administrator |
| `/admins` | Administrator |
| `/createAdmin` | Administrator |
| `/editAdmin/:id` | Administrator |
| `/courses/:courseId/content` | Administrator, Teacher asignado, Student inscripto |
| `/controlPanel` | Teacher |

## Perfil, seguridad y recorrido de inscripción

- `/profile` permite editar los datos personales y la imagen mediante `GET /api/profile` y `PUT /api/profile` con `multipart/form-data`.
- El cambio de contraseña utiliza el mismo `PUT /api/profile`, pero envía JSON con `currentPassword` y `newPassword`. El frontend valida una longitud mínima de 8 caracteres y confirma que ambos campos nuevos coincidan. El mensaje HTTP 401 por contraseña actual incorrecta no invalida la sesión; otros 401 autenticados sí activan el cierre de la sesión rechazada.
- En el detalle de curso, los visitantes que presionan «Inscribirme gratis» ven el modal «¿Ya tenés cuenta o querés crear una?». Los enlaces de Login y Registro conservan el curso de origen para regresar a ese detalle después de autenticarse.
- El Navbar de estudiantes incluye buscador de cursos, Mi aprendizaje, Cursos y un menú de perfil con Mi perfil, Soporte, Contacto y Cerrar sesión.
- El buscador del Navbar envía `?search=` a `/courses`; el catálogo filtra por título, descripción, nivel y categoría.

## Dashboard y prototipo de Valentina

- `/dashboard` conserva el Empty State cuando no existen inscripciones y usa la ilustración local entregada por Diseño.
- Cuando hay cursos, combina `GET /api/enrollments/me` y `GET /api/dashboard`; obtiene también el primer módulo del curso destacado mediante `GET /api/courses/:courseId/modules` para mostrar contenido real junto al estado y progreso.
- El progreso se muestra solamente cuando la API devuelve un porcentaje. Si el curso todavía no tiene lecciones, el frontend indica que el progreso aún no está disponible.
- No se inventan cantidad de sesiones, disponibilidad de tutoría, testimonios reales, progreso ni certificados. Esos datos requieren contenido o endpoints adicionales.

### Reproductor de aprendizaje y progreso (camino de Valentina)

- `/courses/:courseId/start` obtiene el curso, sus módulos y las lecciones de cada módulo usando `GET /api/courses/:courseId/modules` y `GET /api/modules/:moduleId/lessons`.
- Los módulos y las lecciones se ordenan por `position`. El reproductor abre la primera lección pendiente y permite volver a consultar las ya completadas; las lecciones futuras permanecen bloqueadas para mantener el recorrido secuencial.
- El campo `media_url` admite enlaces de YouTube, Vimeo y archivos MP4/WEBM/OGG directos. Si no hay video, se muestra el texto de la lección y un estado visual de material de lectura. Los enlaces externos se abren fuera de SkillUp.
- El botón «Siguiente» ejecuta `POST /api/lessons/:id/complete` con JWT y sin body. El backend verifica la inscripción y registra `completed` y `completed_at` en `lesson_progress` sin duplicar registros.
- Después de cada avance, el reproductor actualiza el estado local con la respuesta del servidor y busca la siguiente lección pendiente, incluso si pertenece al siguiente módulo. Al volver al Dashboard, `GET /api/dashboard` entrega el porcentaje actualizado.
- Si todas las lecciones están completadas, se muestra el modal de felicitaciones y la medalla del handoff de Diseño. El certificado y el PDF que acompañan al prototipo son muestras con datos ilustrativos; no representan una emisión personalizada. El MVP todavía no contempla la emisión automática de certificados.

## Estilos activos

Todo el CSS nuevo y existente que utiliza la aplicación permanece en `src/styles/skillup-styles.css`. No crear ni importar hojas CSS alternativas: ese archivo es la única hoja activa desde `src/main.jsx`.
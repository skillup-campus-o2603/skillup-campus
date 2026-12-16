-- SkillUp Campus - Datos iniciales para Supabase
-- Ejecutar despues de schema.supabase.sql.
-- No elimina ni modifica registros existentes.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

BEGIN;

-- 1. Roles
INSERT INTO public.roles (name)
VALUES ('Administrator'), ('Teacher'), ('Student')
ON CONFLICT (name) DO NOTHING;

-- 2. Usuario administrador
INSERT INTO public.users (
    name, surname, email, username, password,
    country, address, telephone, profile_image_url, role_id
)
SELECT
    'Mariana', 'Admin', 'marianaadmin@gmail.com', 'marianaadmin',
    crypt('marianaADMIN123', gen_salt('bf', 10)),
    'Argentina', 'Av. Corrientes 450', '+54 11 4567890', NULL, r.id
FROM public.roles r
WHERE r.name = 'Administrator'
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.admins (user_id)
SELECT u.id
FROM public.users u
WHERE u.email = 'marianaadmin@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- 3. Usuario profesor
INSERT INTO public.users (
    name, surname, email, username, password,
    country, address, telephone, profile_image_url, role_id
)
SELECT
    'Laura', 'Profe', 'lauraprofe@gmail.com', 'lauraprofe',
    crypt('lauraPROFE123', gen_salt('bf', 10)),
    'Argentina', 'San Martín 890', '+54 351 7654321', NULL, r.id
FROM public.roles r
WHERE r.name = 'Teacher'
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.teachers (user_id)
SELECT u.id
FROM public.users u
WHERE u.email = 'lauraprofe@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- 4. Usuario estudiante
INSERT INTO public.users (
    name, surname, email, username, password,
    country, address, telephone, profile_image_url, role_id
)
SELECT
    'María', 'Marta', 'mariamarta@gmail.com', 'mariamarta',
    crypt('mariaMARTA123', gen_salt('bf', 10)),
    'Argentina', 'Libertad 123', '+54 11 9876543', NULL, r.id
FROM public.roles r
WHERE r.name = 'Student'
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.students (user_id, average_grade)
SELECT u.id, NULL
FROM public.users u
WHERE u.email = 'mariamarta@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- 5. Categorías
INSERT INTO public.categories (name, description)
VALUES
    ('EXCEL', NULL),
    ('DISEÑO UX/UI', NULL),
    ('INTELIGENCIA ARTIFICIAL', NULL),
    ('DISEÑO WEB', NULL),
    ('DISEÑO GRÁFICO', NULL),
    ('TESTING QA', NULL)
ON CONFLICT (name) DO NOTHING;

-- 6. Niveles
INSERT INTO public.levels (name)
VALUES ('Principiante'), ('Intermedio'), ('Avanzado')
ON CONFLICT (name) DO NOTHING;

-- 7. Cursos
WITH cursos_ejemplo (
    title, description, category_name, level_name, duration_minutes, price
) AS (
    VALUES
    (
        'Excel práctico, construcción de dashboards y análisis de datos',
        'Transformá datos complejos en dashboards e informes ejecutivos mediante tablas dinámicas, funciones avanzadas y automatización de procesos clave.',
        'EXCEL', 'Principiante', 960, 0.00::numeric
    ),
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Aprendé a crear experiencias digitales intuitivas y visualmente atractivas, a tu propio ritmo y con el acompañamiento constante de mentores expertos.',
        'DISEÑO UX/UI', 'Principiante', 720, 0.00::numeric
    ),
    (
        'Inteligencia artificial aplicada, creá prompts y automatizaciones reales',
        'Dominá herramientas generativas de IA para automatizar tareas, redactar prompts avanzados y optimizar tus flujos de trabajo diarios sin necesidad de programar.',
        'INTELIGENCIA ARTIFICIAL', 'Principiante', 840, 0.00::numeric
    ),
    (
        'Desarrollo de app con Vibe Coding, diseñá tu primera app con ia',
        'Desarrollá habilidades para iterar rápido, escalar proyectos y diseñar estrategias de distribución y posicionamiento que aseguran el éxito de tu producto.',
        'INTELIGENCIA ARTIFICIAL', 'Principiante', 1200, 0.00::numeric
    ),
    (
        'Desarrollo Web desde Cero, construí tu primer sitio web interactivo',
        'Construí sitios y aplicaciones web interactivas desde cero aprendiendo la estructura, el diseño y la lógica detrás del desarrollo de software moderno.',
        'DISEÑO WEB', 'Principiante', 600, 0.00::numeric
    ),
    (
        'Packaging creativo, desde la idea al empaque real',
        'Aprendé a conceptualizar, estructurar y proyectar envases atractivos y prácticos que potencien el valor de marca y conquisten al público.',
        'DISEÑO GRÁFICO', 'Intermedio', 900, 0.00::numeric
    ),
    (
        'Fundamentos de Testing QA y Automatización',
        'Conocé los fundamentos del aseguramiento de calidad de software (QA) y cómo aplicarlos en proyectos digitales reales. A lo largo del curso vas a aprender a analizar requisitos, diseñar casos de prueba funcionales, detectar y documentar errores con claridad, y dar tus primeros pasos en la automatización de pruebas web para mejorar la estabilidad y calidad de cada producto.',
        'TESTING QA', 'Principiante', 720, 0.00::numeric
    )
)
INSERT INTO public.courses (
    title, description, category_id, level_id, duration_minutes, price, image_url
)
SELECT
    c.title, c.description, cat.id, lvl.id, c.duration_minutes, c.price, NULL
FROM cursos_ejemplo c
JOIN public.categories cat ON cat.name = c.category_name
JOIN public.levels lvl ON lvl.name = c.level_name
WHERE NOT EXISTS (
    SELECT 1
    FROM public.courses existing
    WHERE existing.title = c.title
);

-- 8. Módulos: se vinculan por título del curso, no por ID fijo.
WITH modulos_ejemplo (course_title, title, description, position) AS (
    VALUES
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Historia', 'Introducción al diseño UX/UI.', 1
    ),
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Fundamentos', 'Principios básicos de usabilidad.', 2
    ),
    (
        'Fundamentos de Testing QA y Automatización',
        'Historia de Testing QA',
        'Evolución del aseguramiento de calidad, tipos de pruebas y rol del QA en el ciclo de desarrollo.',
        1
    ),
    (
        'Fundamentos de Testing QA y Automatización',
        'Fundamentos de Testing QA y Automatización',
        'Aprendé a detectar errores y automatizar pruebas desde cero.',
        2
    )
)
INSERT INTO public.modules (course_id, title, description, position)
SELECT c.id, m.title, m.description, m.position
FROM modulos_ejemplo m
JOIN public.courses c ON c.title = m.course_title
WHERE NOT EXISTS (
    SELECT 1
    FROM public.modules existing
    WHERE existing.course_id = c.id
      AND existing.position = m.position
);

-- 9. Lecciones: se vinculan por curso y título del módulo.
WITH lecciones_ejemplo (
    course_title, module_title, title, content, duration_minutes, position
) AS (
    VALUES
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Historia', 'Diseñando', '¿Cómo hacer logos?', 1, 1
    ),
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Historia', 'Wireframes', 'Creación de bocetos de baja fidelidad.', 2, 2
    ),
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Fundamentos', 'Diseño web',
        'Aprende a hacer diseños que mejoren la experiencia del usuario.', 3, 1
    ),
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Fundamentos', 'Juegos', 'Conviértete en un game artist.', 4, 2
    ),
    (
        'Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales',
        'Fundamentos', 'Figma', 'Aprende a usar esta poderosa herramienta.', 5, 3
    ),
    (
        'Fundamentos de Testing QA y Automatización',
        'Fundamentos de Testing QA y Automatización', 'Diseño de casos de prueba',
        'Criterios de aceptación y escenarios críticos.', 5, 1
    ),
    (
        'Fundamentos de Testing QA y Automatización',
        'Fundamentos de Testing QA y Automatización', 'Automatización con Python y Selenium',
        'Localizadores estables y ejecución repetible.', 7, 2
    )
)
INSERT INTO public.lessons (
    module_id, title, content, media_url, duration_minutes, position
)
SELECT
    m.id, l.title, l.content, NULL, l.duration_minutes, l.position
FROM lecciones_ejemplo l
JOIN public.courses c ON c.title = l.course_title
JOIN public.modules m
    ON m.course_id = c.id
   AND m.title = l.module_title
WHERE NOT EXISTS (
    SELECT 1
    FROM public.lessons existing
    WHERE existing.module_id = m.id
      AND existing.position = l.position
);

COMMIT;

-- Verificación de cantidades.
SELECT 'roles' AS tabla, COUNT(*) AS cantidad FROM public.roles
UNION ALL SELECT 'users', COUNT(*) FROM public.users
UNION ALL SELECT 'categories', COUNT(*) FROM public.categories
UNION ALL SELECT 'levels', COUNT(*) FROM public.levels
UNION ALL SELECT 'courses', COUNT(*) FROM public.courses
UNION ALL SELECT 'modules', COUNT(*) FROM public.modules
UNION ALL SELECT 'lessons', COUNT(*) FROM public.lessons;
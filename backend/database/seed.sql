-- SkillUp Campus - Datos iniciales para desarrollo local
-- Ejecutar DESPUES de schema.sql, conectado a la base de datos del proyecto.
-- Reejecutable: no duplica roles, categorias, niveles ni los cursos de ejemplo.
-- No elimina ni modifica registros existentes.

BEGIN;

-- Roles usados por la autenticacion y autorizacion.
INSERT INTO public.roles (name)
VALUES ('Administrator'), ('Teacher'), ('Student')
ON CONFLICT (name) DO NOTHING;

-- Usuario de ejemplo y también se crea administrador
CREATE EXTENSION IF NOT EXISTS pgcrypto;
WITH nuevo_usuario AS (
  INSERT INTO public.users (
    name,
    surname,
    email,
    username,
    password,
    country,
    address,
    telephone,
    profile_image_url,
    role_id
  ) VALUES
  (
    'Mariana',
    'Admin',
    'marianaadmin@gmail.com',
    'marianaadmin',
    crypt('marianaADMIN123', gen_salt('bf', 10)),
    'Argentina',
    'Av. Corrientes 450',
    '+54 11 4567890',
    NULL,
    1 -- Verifica que el ID 1 corresponda al rol 'administrator'
  )
  RETURNING id
)
INSERT INTO public.admins (user_id)
SELECT id
FROM nuevo_usuario;

-- Usuario de ejemplo y también se crea profesor.
WITH nuevo_usuario AS (
  INSERT INTO public.users (
    name,
    surname,
    email,
    username,
    password,
    country,
    address,
    telephone,
    profile_image_url,
    role_id
  ) VALUES
  (
    'Laura',
    'Profe',
    'lauraprofe@gmail.com',
    'lauraprofe',
    crypt('lauraPROFE123', gen_salt('bf', 10)),
    'Argentina',
    'San Martín 890',
    '+54 351 7654321',
    NULL,
    2 -- Verifica que el ID 2 corresponda al rol 'teacher'
  )
  RETURNING id
)
INSERT INTO public.teachers (user_id)
SELECT id
FROM nuevo_usuario;

-- Usuario de ejemplo y también se crea estudiante.
WITH nuevo_usuario AS (
  INSERT INTO public.users (
    name,
    surname,
    email,
    username,
    password,
    country,
    address,
    telephone,
    profile_image_url,
    role_id
  ) VALUES
  (
    'María',
    'Marta',
    'mariamarta@gmail.com',
    'mariamarta',
    crypt('mariaMARTA123', gen_salt('bf', 10)),
    'Argentina',
    'Libertad 123',
    '+54 11 9876543',
    NULL,
    3 -- Verifica que el ID 3 corresponda al rol 'student'

    -- Este sería un ejemplo posible para la estudiante Valentina
    /*
      'Valentina',
      'Gonzalez',
      'valentinagonzalez@gmail.com',
      'valentinagonzalez',
      crypt('valentinaG123', gen_salt('bf', 10)),
      'Argentina',
      'Libertad 123',
      '+54 11 9876543',
      NULL,
      3
    */
  )
  RETURNING id
)
INSERT INTO public.students (user_id, average_grade)
SELECT id, NULL
FROM nuevo_usuario;

-- Categorias disponibles para el catalogo.
INSERT INTO public.categories (name, description)
VALUES
  -- Valores antiguos
  /*
    ('Programación', 'Desarrollo de software y programación'),
    ('Diseño', 'Diseño visual y experiencia de usuario'),
    ('Marketing', 'Marketing y comunicación digital'),
    ('Datos', 'Análisis y gestión de datos'),
    ('Negocios', 'Gestión y emprendimientos')
  */
  ('EXCEL', NULL),
  ('DISEÑO UX/UI', NULL),
  ('INTELIGENCIA ARTIFICIAL', NULL),
  ('DISEÑO WEB', NULL),
  ('DISEÑO GRÁFICO', NULL),
  ('TESTING QA', NULL)
ON CONFLICT (name) DO NOTHING;

-- Niveles de dificultad.
INSERT INTO public.levels (name)
VALUES ('Principiante'), ('Intermedio'), ('Avanzado')
ON CONFLICT (name) DO NOTHING;

-- Cursos de demostracion. Los IDs de categorias y niveles se buscan por nombre,
-- porque las secuencias IDENTITY pueden generar IDs distintos en cada equipo.
WITH cursos_ejemplo (title, description, category_name, level_name, duration_minutes, price) AS (
  VALUES
    -- Valores antiguos
    /*
      ('Introducción al desarrollo web', 'Conocé los fundamentos de HTML, CSS y JavaScript para crear sitios web.', 'Programación', 'Principiante', 960, 0.00::numeric),
      ('Diseño de experiencias digitales', 'Aprendé principios de UX/UI y diseño de interfaces centradas en las personas.', 'Diseño', 'Principiante', 720, 0.00::numeric),
      ('Primeros pasos en análisis de datos', 'Explorá datos, identificá patrones y comunicá hallazgos.', 'Datos', 'Principiante', 840, 0.00::numeric),
      ('Python desde cero', 'Introducción a variables, estructuras de control, funciones y colecciones.', 'Programación', 'Principiante', 1200, 0.00::numeric),
      ('Marketing digital para emprendedores', 'Conocé los fundamentos de contenidos, campañas y métricas digitales.', 'Marketing', 'Principiante', 600, 0.00::numeric),
      ('Gestión de proyectos', 'Planificación, seguimiento y colaboración en proyectos de equipos.', 'Negocios', 'Intermedio', 900, 0.00::numeric)
    */
    ('Excel práctico, construcción de dashboards y análisis de datos', 'Transformá datos complejos en dashboards e informes ejecutivos mediante tablas dinámicas, funciones avanzadas y automatización de procesos clave.', 'EXCEL', 'Principiante', 960, 0.00::numeric),
    ('Descubrí el mundo del diseño UX/UI, transformá ideas en experiencias digitales', 'Aprendé a crear experiencias digitales intuitivas y visualmente atractivas, a tu propio ritmo y con el acompañamiento constante de mentores expertos.', 'DISEÑO UX/UI', 'Principiante', 720, 0.00::numeric),
    ('Inteligencia artificial aplicada, creá prompts y automatizaciones reales', 'Dominá herramientas generativas de IA para automatizar tareas, redactar prompts avanzados y optimizar tus flujos de trabajo diarios sin necesidad de programar.', 'INTELIGENCIA ARTIFICIAL', 'Principiante', 840, 0.00::numeric),
    ('Desarrollo de app con Vibe Coding, diseñá tu primera app con ia', 'Desarrollá habilidades para iterar rápido, escalar proyectos y diseñar estrategias de distribución y posicionamiento que aseguran el éxito de tu producto.', 'INTELIGENCIA ARTIFICIAL', 'Principiante', 1200, 0.00::numeric),
    ('Desarrollo Web desde Cero, construí tu primer sitio web interactivo', 'Construí sitios y aplicaciones web interactivas desde cero aprendiendo la estructura, el diseño y la lógica detrás del desarrollo de software moderno.', 'DISEÑO WEB', 'Principiante', 600, 0.00::numeric),
    ('Packaging creativo, desde la idea al empaque real', 'Aprendé a conceptualizar, estructurar y proyectar envases atractivos y prácticos que potencien el valor de marca y conquisten al público.', 'DISEÑO GRÁFICO', 'Intermedio', 900, 0.00::numeric),
    ('Fundamentos de Testing QA y Automatización', 'Conocé los fundamentos del aseguramiento de calidad de software (QA) y cómo aplicarlos en proyectos digitales reales. A lo largo del curso vas a aprender a analizar requisitos, diseñar casos de prueba funcionales, detectar y documentar errores con claridad, y dar tus primeros pasos en la automatización de pruebas web para mejorar la estabilidad y calidad de cada producto.', 'TESTING QA', 'Principiante', 720, 0.00::numeric)
)
INSERT INTO public.courses (title, description, category_id, level_id, duration_minutes, price, image_url)
SELECT c.title, c.description, cat.id, lvl.id, c.duration_minutes, c.price, NULL
FROM cursos_ejemplo AS c
JOIN public.categories AS cat ON cat.name = c.category_name
JOIN public.levels AS lvl ON lvl.name = c.level_name
WHERE NOT EXISTS (
  SELECT 1 FROM public.courses AS existing WHERE existing.title = c.title
);

-- Módulos y lecciones para el curso de diseño UX/UI. Se asume que el curso de diseño UX/UI tiene ID 3. Ajustar según corresponda.
INSERT INTO public.modules (course_id, title, description, "position")
VALUES
  // Camino Estudiante, UX/UI
  (3, 'Historia', 'Introducción al diseño UX/UI.', 1),
  (3, 'Fundamentos', 'Principios básicos de usabilidad.', 2),
  // Caminio Administrador, Testing QA
  (7, 'Historia de Testing QA', 'Evolución del aseguramiento de calidad, tipos de pruebas y rol del QA en el ciclo de desarrollo.', 1),
  (7, 'Fundamentos de Testing QA y Automatización', 'Aprendé a detectar errores y automatizar pruebas desde cero.', 2)
ON CONFLICT (course_id, "position") DO NOTHING;

INSERT INTO public.lessons (module_id, title, content, media_url, duration_minutes, "position")
VALUES
  // Camino Estudiante, UX/UI
  (1, 'Diseñando', '¿Cómo hacer logos?', NULL, 1, 1),
  (1, 'Wireframes', 'Creación de bocetos de baja fidelidad.', NULL, 2, 2),
	(2, 'Diseño web', 'Aprende a hacer diseños que mejoren la experiencia del usuario.', NULL, 3, 1),
	(2, 'Juegos', 'Conviértete en un game artist.', NULL, 4, 2),
	(2, 'Figma', 'Aprende a usar esta poderosa herramienta.', NULL, 5, 3),
  // Caminio Administrador, Testing QA
  (6, 'Diseño de casos de prueba', 'Criterios de aceptación y escenarios críticos.', NULL, 5, 1),
  (6, 'Automatización con Python y Selenium', 'Localizadores estables y ejecución repetible.', NULL, 7, 2)
ON CONFLICT (module_id, "position") DO NOTHING;

COMMIT;

-- Consultas de verificacion (solo lectura).
SELECT 'roles' AS tabla, COUNT(*) AS cantidad FROM public.roles
UNION ALL SELECT 'categories', COUNT(*) FROM public.categories
UNION ALL SELECT 'levels', COUNT(*) FROM public.levels
UNION ALL SELECT 'courses', COUNT(*) FROM public.courses;
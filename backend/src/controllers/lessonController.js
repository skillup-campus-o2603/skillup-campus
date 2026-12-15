const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');
const Lesson = require('../models/Lesson');
const Module = require('../models/Module');
const Enrollment = require('../models/Enrollment');
const {
  canManageCourse,
  canViewCourse
} = require('./moduleController');

// Obtener el curso al que pertenece una lección o módulo
const getModuleCourse = async (moduleId) => {
  const module = await Module.findByPk(moduleId);

  if (!module) {
    return null;
  }

  return module.course_id;
};


// Listar lecciones de un módulo
const getLessonsByModule = async (req, res) => {
  try {
    const { moduleId } = req.params;

    if (!Number.isInteger(Number(moduleId)) || Number(moduleId) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID del módulo no es válido.'
      });
    }

    const courseId = await getModuleCourse(moduleId);

    if (!courseId) {
      return res.status(404).json({
        success: false,
        message: 'Módulo no encontrado.'
      });
    }

    const authorized = await canViewCourse(req.user, courseId);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para acceder a las lecciones de este módulo.'
      });
    }

    let lessons;

    // Si es estudiante, consultar también su progreso personal
    if (req.user.role === 'Student') {
      const enrollment = await Enrollment.findOne({
        where: {
          user_id: req.user.id,
          course_id: courseId
        }
      });

      if (!enrollment) {
        return res.status(403).json({
          success: false,
          message: 'No tienes una inscripción activa en este curso.'
        });
      }

      lessons = await sequelize.query(
        `SELECT
            l.*,
            COALESCE(lp.completed, FALSE) AS completed,
            lp.completed_at AS completed_at
         FROM public.lessons l
         LEFT JOIN public.lesson_progress lp
           ON lp.lesson_id = l.id
           AND lp.enrollment_id = :enrollmentId
         WHERE l.module_id = :moduleId
         ORDER BY l.position ASC`,
        {
          replacements: {
            enrollmentId: enrollment.id,
            moduleId: Number(moduleId)
          },
          type: QueryTypes.SELECT
        }
      );
    } else {
      // Administradores y docentes reciben el listado habitual
      lessons = await Lesson.findAll({
        where: { module_id: moduleId },
        order: [['position', 'ASC']]
      });
    }

    return res.status(200).json({
      success: true,
      data: lessons
    });

  } catch (error) {
    console.error('Error al obtener lecciones:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al obtener las lecciones.'
    });
  }
};


// Crear una lección dentro de un módulo
const createLesson = async (req, res) => {
  try {
    const { moduleId } = req.params;
    const {
      title,
      content,
      media_url,
      duration_minutes,
      position
    } = req.body;

    if (!Number.isInteger(Number(moduleId)) || Number(moduleId) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID del módulo no es válido.'
      });
    }

    if (typeof title !== 'string' || !title.trim() || title.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: 'El título es obligatorio y no puede superar los 150 caracteres.'
      });
    }

    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'El contenido de la lección es obligatorio.'
      });
    }

    if (
      media_url !== undefined &&
      media_url !== null &&
      typeof media_url !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'La URL del material debe ser un texto.'
      });
    }

    const parsedDuration = duration_minutes === undefined || duration_minutes === null
      ? null
      : Number(duration_minutes);

    if (
      parsedDuration !== null &&
      (!Number.isInteger(parsedDuration) || parsedDuration <= 0)
    ) {
      return res.status(400).json({
        success: false,
        message: 'La duración debe ser un número entero mayor que cero.'
      });
    }

    const parsedPosition = Number(position);

    if (!Number.isInteger(parsedPosition) || parsedPosition <= 0) {
      return res.status(400).json({
        success: false,
        message: 'La posición debe ser un número entero mayor que cero.'
      });
    }

    const courseId = await getModuleCourse(moduleId);

    if (!courseId) {
      return res.status(404).json({
        success: false,
        message: 'Módulo no encontrado.'
      });
    }

    const authorized = await canManageCourse(req.user, courseId);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar este módulo.'
      });
    }

    const newLesson = await Lesson.create({
      module_id: Number(moduleId),
      title: title.trim(),
      content: content.trim(),
      media_url: media_url?.trim() || null,
      duration_minutes: parsedDuration,
      position: parsedPosition
    });

    return res.status(201).json({
      success: true,
      message: 'Lección creada correctamente.',
      data: newLesson
    });

  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError' || error.parent?.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Ya existe una lección con esa posición en el módulo.'
      });
    }

    console.error('Error al crear lección:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al crear la lección.'
    });
  }
};

// Editar una lección
const updateLesson = async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID de la lección no es válido.'
      });
    }

    const lesson = await Lesson.findByPk(id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lección no encontrada.'
      });
    }

    const courseId = await getModuleCourse(lesson.module_id);
    const authorized = await canManageCourse(req.user, courseId);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar esta lección.'
      });
    }

    const {
      title,
      content,
      media_url,
      duration_minutes,
      position
    } = req.body;

    const updates = {};

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim() || title.trim().length > 150) {
        return res.status(400).json({
          success: false,
          message: 'El título es obligatorio y no puede superar los 150 caracteres.'
        });
      }

      updates.title = title.trim();
    }

    if (content !== undefined) {
      if (typeof content !== 'string' || !content.trim()) {
        return res.status(400).json({
          success: false,
          message: 'El contenido no puede estar vacío.'
        });
      }

      updates.content = content.trim();
    }

    if (media_url !== undefined) {
      if (media_url !== null && typeof media_url !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'La URL del material debe ser un texto.'
        });
      }

      updates.media_url = media_url?.trim() || null;
    }

    if (duration_minutes !== undefined) {
      const parsedDuration = duration_minutes === null
        ? null
        : Number(duration_minutes);

      if (
        parsedDuration !== null &&
        (!Number.isInteger(parsedDuration) || parsedDuration <= 0)
      ) {
        return res.status(400).json({
          success: false,
          message: 'La duración debe ser un número entero mayor que cero.'
        });
      }

      updates.duration_minutes = parsedDuration;
    }

    if (position !== undefined) {
      const parsedPosition = Number(position);

      if (!Number.isInteger(parsedPosition) || parsedPosition <= 0) {
        return res.status(400).json({
          success: false,
          message: 'La posición debe ser un número entero mayor que cero.'
        });
      }

      updates.position = parsedPosition;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Debes enviar al menos un campo para actualizar.'
      });
    }

    await lesson.update(updates);

    return res.status(200).json({
      success: true,
      message: 'Lección actualizada correctamente.',
      data: lesson
    });

  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError' || error.parent?.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Ya existe una lección con esa posición en el módulo.'
      });
    }

    console.error('Error al actualizar lección:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al actualizar la lección.'
    });
  }
};

// Eliminar una lección
const deleteLesson = async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID de la lección no es válido.'
      });
    }

    const lesson = await Lesson.findByPk(id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lección no encontrada.'
      });
    }

    const courseId = await getModuleCourse(lesson.module_id);
    const authorized = await canManageCourse(req.user, courseId);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar esta lección.'
      });
    }

    const progressCount = await sequelize.query(
      `SELECT COUNT(*)::integer AS total
       FROM lesson_progress
       WHERE lesson_id = :lessonId`,
      {
        replacements: { lessonId: lesson.id },
        type: QueryTypes.SELECT
      }
    );

    if (progressCount[0].total > 0) {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar la lección porque tiene registros de progreso asociados.',
        progress_count: progressCount[0].total
      });
    }

    await lesson.destroy();

    return res.status(200).json({
      success: true,
      message: 'Lección eliminada correctamente.'
    });

  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar la lección porque tiene registros relacionados.'
      });
    }

    console.error('Error al eliminar lección:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al eliminar la lección.'
    });
  }
};

// Marcar una lección como completada por el estudiante
const completeLesson = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Validar el ID de la lección
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID de la lección no es válido.'
      });
    }

    // Buscar la lección
    const lesson = await Lesson.findByPk(id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Lección no encontrada.'
      });
    }

    // Obtener el curso al que pertenece la lección
    const courseId = await getModuleCourse(lesson.module_id);

    // Buscar la inscripción del estudiante en ese curso
    const enrollment = await Enrollment.findOne({
      where: {
        user_id: userId,
        course_id: courseId
      }
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: 'Debes estar inscripto en el curso para completar sus lecciones.'
      });
    }

    // Registrar el progreso sin generar duplicados
    const result = await sequelize.query(
      `INSERT INTO public.lesson_progress (
          enrollment_id,
          lesson_id,
          completed,
          completed_at
       )
       VALUES (
          :enrollmentId,
          :lessonId,
          TRUE,
          NOW()
       )
       ON CONFLICT (enrollment_id, lesson_id)
       DO UPDATE SET
          completed = TRUE,
          completed_at = COALESCE(
            lesson_progress.completed_at,
            EXCLUDED.completed_at
          )
       RETURNING enrollment_id, lesson_id, completed, completed_at`,
      {
        replacements: {
          enrollmentId: enrollment.id,
          lessonId: lesson.id
        },
        type: QueryTypes.SELECT
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Lección completada correctamente.',
      data: result[0]
    });

  } catch (error) {
    console.error('Error al completar la lección:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al completar la lección.'
    });
  }
};

module.exports = {
  getLessonsByModule,
  createLesson,
  updateLesson,
  deleteLesson,
  completeLesson
};
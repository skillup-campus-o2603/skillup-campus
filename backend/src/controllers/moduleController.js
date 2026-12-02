const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');
const Module = require('../models/Module');
const Course = require('../models/Course');
const Teacher = require('../models/Teacher');
const Enrollment = require('../models/Enrollment');

// Comprobar si el usuario puede gestionar un curso
const canManageCourse = async (user, courseId) => {
  // El administrador puede gestionar cualquier curso
  if (user.role === 'Administrator') {
    return true;
  }

  // Obtener el perfil de profesor asociado al usuario
  const teacher = await Teacher.findOne({
    where: { user_id: user.id }
  });

  if (!teacher) {
    return false;
  }

  // Comprobar si el profesor está asignado al curso
  const assignment = await sequelize.query(
    `SELECT 1
     FROM course_teachers
     WHERE teacher_id = :teacherId
       AND course_id = :courseId
     LIMIT 1`,
    {
      replacements: {
        teacherId: teacher.id,
        courseId
      },
      type: QueryTypes.SELECT
    }
  );

  return assignment.length > 0;
};

// Comprobar si el usuario puede consultar el contenido de un curso
const canViewCourse = async (user, courseId) => {
  // El administrador puede consultar cualquier curso
  if (user.role === 'Administrator') {
    return true;
  }

  // El profesor debe estar asignado al curso
  if (user.role === 'Teacher') {
    return await canManageCourse(user, courseId);
  }

  // El estudiante debe estar inscripto en el curso
  if (user.role === 'Student') {
    const enrollment = await Enrollment.findOne({
      where: {
        user_id: user.id,
        course_id: courseId
      }
    });

    return Boolean(enrollment);
  }

  return false;
};


// Listar módulos de un curso
const getModulesByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!Number.isInteger(Number(courseId)) || Number(courseId) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID del curso no es válido.'
      });
    }

    const course = await Course.findByPk(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Curso no encontrado.'
      });
    }

    const authorized = await canViewCourse(req.user, courseId);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para acceder a los módulos de este curso.'
      });
    }

    const modules = await Module.findAll({
      where: { course_id: courseId },
      order: [['position', 'ASC']]
    });

    return res.status(200).json({
      success: true,
      data: modules
    });

  } catch (error) {
    console.error('Error al obtener módulos:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al obtener los módulos.'
    });
  }
};

// Crear un módulo dentro de un curso
const createModule = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, description, position } = req.body;

    if (!Number.isInteger(Number(courseId)) || Number(courseId) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID del curso no es válido.'
      });
    }

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'El título del módulo es obligatorio.'
      });
    }

    if (title.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: 'El título no puede superar los 150 caracteres.'
      });
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'La descripción debe ser un texto.'
      });
    }

    const parsedPosition = Number(position);

    if (!Number.isInteger(parsedPosition) || parsedPosition <= 0) {
      return res.status(400).json({
        success: false,
        message: 'La posición debe ser un número entero mayor que cero.'
      });
    }

    const course = await Course.findByPk(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Curso no encontrado.'
      });
    }

    const authorized = await canManageCourse(req.user, courseId);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar este curso.'
      });
    }

    const newModule = await Module.create({
      course_id: Number(courseId),
      title: title.trim(),
      description: description?.trim() || null,
      position: parsedPosition
    });

    return res.status(201).json({
      success: true,
      message: 'Módulo creado correctamente.',
      data: newModule
    });

  } catch (error) {
    if (
      error.name === 'SequelizeUniqueConstraintError' ||
      error.name === 'SequelizeDatabaseError' &&
      error.parent?.code === '23505'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Ya existe un módulo con esa posición en el curso.'
      });
    }

    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(404).json({
        success: false,
        message: 'El curso indicado no existe.'
      });
    }

    console.error('Error al crear módulo:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al crear el módulo.'
    });
  }
};


// Editar un módulo
const updateModule = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, position } = req.body;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID del módulo no es válido.'
      });
    }

    const module = await Module.findByPk(id);

    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Módulo no encontrado.'
      });
    }

    const authorized = await canManageCourse(req.user, module.course_id);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para modificar este módulo.'
      });
    }

    const updates = {};

    if (title !== undefined) {
      if (
        typeof title !== 'string' ||
        !title.trim() ||
        title.trim().length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: 'El título es obligatorio y no puede superar los 150 caracteres.'
        });
      }

      updates.title = title.trim();
    }

    if (description !== undefined) {
      if (description !== null && typeof description !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'La descripción debe ser un texto.'
        });
      }

      updates.description = description?.trim() || null;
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

    await module.update(updates);

    return res.status(200).json({
      success: true,
      message: 'Módulo actualizado correctamente.',
      data: module
    });

  } catch (error) {
    if (
      error.name === 'SequelizeUniqueConstraintError' ||
      error.parent?.code === '23505'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Ya existe un módulo con esa posición en el curso.'
      });
    }

    console.error('Error al actualizar módulo:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al actualizar el módulo.'
    });
  }
};


// Eliminar un módulo
const deleteModule = async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'El ID del módulo no es válido.'
      });
    }

    const module = await Module.findByPk(id);

    if (!module) {
      return res.status(404).json({
        success: false,
        message: 'Módulo no encontrado.'
      });
    }

    const authorized = await canManageCourse(req.user, module.course_id);

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: 'No tienes permisos para eliminar este módulo.'
      });
    }

    const lessonsCount = await sequelize.query(
      `SELECT COUNT(*)::integer AS total
       FROM lessons
       WHERE module_id = :moduleId`,
      {
        replacements: { moduleId: module.id },
        type: QueryTypes.SELECT
      }
    );

    if (lessonsCount[0].total > 0) {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar el módulo porque contiene lecciones.',
        lessons_count: lessonsCount[0].total
      });
    }

    await module.destroy();

    return res.status(200).json({
      success: true,
      message: 'Módulo eliminado correctamente.'
    });

  } catch (error) {
    if (error.name === 'SequelizeForeignKeyConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'No se puede eliminar el módulo porque tiene registros relacionados.'
      });
    }

    console.error('Error al eliminar módulo:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno al eliminar el módulo.'
    });
  }
};

module.exports = {
  getModulesByCourse,
  createModule,
  updateModule,
  deleteModule,
  canManageCourse,
  canViewCourse
};
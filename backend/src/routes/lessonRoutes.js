const express = require('express');

const {
  getLessonsByModule,
  createLesson,
  updateLesson,
  deleteLesson
} = require('../controllers/lessonController');

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = express.Router();

// Consultar lecciones: Administrator, Teacher y Student
router.get(
  '/modules/:moduleId/lessons',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher', 'Student'),
  getLessonsByModule
);

// Crear lección: Administrator y Teacher
router.post(
  '/modules/:moduleId/lessons',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher'),
  createLesson
);

// Editar lección: Administrator y Teacher
router.put(
  '/lessons/:id',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher'),
  updateLesson
);

// Eliminar lección: Administrator y Teacher
router.delete(
  '/lessons/:id',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher'),
  deleteLesson
);

module.exports = router;
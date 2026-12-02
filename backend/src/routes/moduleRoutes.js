const express = require('express');

const {
  getModulesByCourse,
  createModule,
  updateModule,
  deleteModule
} = require('../controllers/moduleController');

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const router = express.Router();

// Consultar módulos: Administrator, Teacher y Student
router.get(
  '/courses/:courseId/modules',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher', 'Student'),
  getModulesByCourse
);

// Crear módulo: Administrator y Teacher
router.post(
  '/courses/:courseId/modules',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher'),
  createModule
);

// Editar módulo: Administrator y Teacher
router.put(
  '/modules/:id',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher'),
  updateModule
);

// Eliminar módulo: Administrator y Teacher
router.delete(
  '/modules/:id',
  authMiddleware,
  roleMiddleware('Administrator', 'Teacher'),
  deleteModule
);

module.exports = router;
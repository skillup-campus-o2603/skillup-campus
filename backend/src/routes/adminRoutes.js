const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');

const {
  getStatistics,
  getUsers,
  getStudents,
  getTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  getAdministrators,
  createAdministrator,
  updateAdministrator,
  deleteAdministrator
} = require('../controllers/adminController');

router.use(authMiddleware);
router.use(roleMiddleware('Administrator'));
router.get('/statistics', getStatistics);
router.get('/users', getUsers);
router.get('/students', getStudents);
router.get('/teachers', getTeachers);
router.post('/teachers', createTeacher);
router.put('/teachers/:id', updateTeacher);
router.delete('/teachers/:id', deleteTeacher);
router.get('/administrators', getAdministrators);
router.post('/administrators', createAdministrator);
router.put('/administrators/:id', updateAdministrator);
router.delete('/administrators/:id', deleteAdministrator);

module.exports = router;
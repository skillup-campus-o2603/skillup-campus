const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const profileController = require('../controllers/profileController');
const upload = require('../middlewares/uploadMiddleware');

// Todas las rutas del perfil requieren autenticación
router.use(authMiddleware);

// GET /api/profile
router.get('/', profileController.getProfile);

// PUT /api/profile
router.put('/', (req, res, next) => {
  upload.single('profile_image')(req, res, (error) => {
    if (error) {
      if (error instanceof require('multer').MulterError) {
        return res.status(400).json({
          success: false,
          message: error.code === 'LIMIT_FILE_SIZE'
            ? 'La imagen no puede superar los 2 MB'
            : 'Error al recibir la imagen'
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    next();
  });
}, profileController.updateProfile);

module.exports = router;
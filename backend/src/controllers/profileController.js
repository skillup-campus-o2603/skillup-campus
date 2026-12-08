const fs = require('fs/promises');
const path = require('path');
const { randomUUID } = require('crypto');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Role = require('../models/Role');

const uploadDirectory = path.join(
  __dirname,
  '../../uploads/profile-images'
);

// Elimina únicamente imágenes administradas por este módulo
const deleteProfileImage = async (imageUrl) => {
  if (!imageUrl || typeof imageUrl !== 'string') return;

  const prefix = '/uploads/profile-images/';

  if (!imageUrl.startsWith(prefix)) return;

  const filename = path.basename(imageUrl);

  if (filename !== path.basename(imageUrl) || !filename) return;

  const filePath = path.join(uploadDirectory, filename);

  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error('Error al eliminar imagen:', error);
    }
  }
};

// GET /api/profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Role,
          as: 'role',
          attributes: ['id', 'name']
        }
      ]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Perfil obtenido correctamente',
      data: user
    });

  } catch (error) {
    console.error('Error al obtener perfil:', error);

    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

// PUT /api/profile
const updateProfile = async (req, res) => {
  let newImagePath = null;
  let databaseUpdated = false;

  try {
    const body = req.body || {};
    const user = await User.findByPk(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const allowedFields = [
      'name',
      'surname',
      'email',
      'username',
      'country',
      'address',
      'telephone'
    ];

    const updates = {};

    const { currentPassword, newPassword } = body;

    const wantsPasswordChange =
      currentPassword !== undefined || newPassword !== undefined;

    if (wantsPasswordChange) {
      if (
        typeof currentPassword !== 'string' ||
        typeof newPassword !== 'string' ||
        !currentPassword ||
        !newPassword
      ) {
        return res.status(400).json({
          success: false,
          message: 'Debés ingresar la contraseña actual y la nueva contraseña'
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'La nueva contraseña debe tener al menos 8 caracteres'
        });
      }

      const validPassword = await bcrypt.compare(
        currentPassword,
        user.password
      );

      if (!validPassword) {
        return res.status(401).json({
          success: false,
          message: 'La contraseña actual es incorrecta'
        });
      }

      updates.password = await bcrypt.hash(newPassword, 10);
    }

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        updates[field] = body[field];
      }
    }

    const removeImage = body.remove_profile_image;

    if (
      removeImage !== undefined &&
      removeImage !== 'true' &&
      removeImage !== 'false'
    ) {
      return res.status(400).json({
        success: false,
        message: 'remove_profile_image debe ser true o false'
      });
    }

    if (req.file && removeImage === 'true') {
      return res.status(400).json({
        success: false,
        message: 'No se puede subir y eliminar una foto en la misma solicitud'
      });
    }

    if (
      Object.keys(updates).length === 0 &&
      !req.file &&
      removeImage !== 'true'
    ) {
      return res.status(400).json({
        success: false,
        message: 'No se enviaron datos válidos para actualizar'
      });
    }

    // Validar campos obligatorios cuando se envían
    const requiredFields = [
      'name',
      'surname',
      'email',
      'username',
      'country'
    ];

    for (const field of requiredFields) {
      if (
        Object.prototype.hasOwnProperty.call(updates, field) &&
        (typeof updates[field] !== 'string' || !updates[field].trim())
      ) {
        return res.status(400).json({
          success: false,
          message: `El campo ${field} no puede estar vacío`
        });
      }
    }

    // Normalizar valores
    for (const field of ['name', 'surname', 'email', 'username', 'country']) {
      if (updates[field]) {
        updates[field] = updates[field].trim();
      }
    }

    if (updates.email) {
      updates.email = updates.email.toLowerCase();
    }

    for (const field of ['address', 'telephone']) {
      if (Object.prototype.hasOwnProperty.call(updates, field)) {
        updates[field] = updates[field]?.trim() || null;
      }
    }

    const oldImageUrl = user.profile_image_url;

    // Guardar la nueva imagen si se recibió una
    if (req.file) {
      await fs.mkdir(uploadDirectory, { recursive: true });

      const extensionByMimeType = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp'
      };

      const extension = extensionByMimeType[req.file.mimetype];

      if (!extension) {
        return res.status(400).json({
          success: false,
          message: 'Formato de imagen no permitido'
        });
      }

      const filename = `${randomUUID()}${extension}`;

      newImagePath = path.join(uploadDirectory, filename);

      await fs.writeFile(newImagePath, req.file.buffer, {
        flag: 'wx'
      });

      updates.profile_image_url = `/uploads/profile-images/${filename}`;
    }

    // Si se solicitó eliminar la foto
    if (removeImage === 'true') {
      updates.profile_image_url = null;
    }

    await user.update(updates);
    databaseUpdated = true;

    // Después de actualizar la BD, eliminar la imagen anterior
    if (req.file || removeImage === 'true') {
      if (oldImageUrl) {
        await deleteProfileImage(oldImageUrl);
      }
    }

    const updatedUser = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: Role,
          as: 'role',
          attributes: ['id', 'name']
        }
      ]
    });

    return res.status(200).json({
      success: true,
      message: 'Perfil actualizado correctamente',
      data: updatedUser
    });

  } catch (error) {
    console.error('Error al actualizar perfil:', error);

    // Si falló la operación, eliminar la imagen nueva que se alcanzó a guardar
    if (newImagePath && !databaseUpdated) {
      try {
        await fs.unlink(newImagePath);
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') {
          console.error('Error al limpiar imagen nueva:', cleanupError);
        }
      }
    }

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({
        success: false,
        message: 'El email o nombre de usuario ya está registrado'
      });
    }

    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Los datos enviados no son válidos'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};

module.exports = {
  getProfile,
  updateProfile
};
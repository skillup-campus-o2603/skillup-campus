const { randomUUID } = require('crypto');
const bcrypt = require('bcryptjs');

const supabase = require('../config/supabase');
const User = require('../models/User');
const Role = require('../models/Role');

const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'profile-images';

// Genera una URL temporal para mostrar una imagen privada
const getProfileData = async (user) => {
  const profileData = user.toJSON();
  const imagePath = profileData.profile_image_url;

  if (!imagePath || imagePath.startsWith('/uploads/profile-images/')) {
    return profileData;
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(imagePath, 60 * 10);

  if (error) {
    console.error('Error al generar URL de imagen:', error.message);
    profileData.profile_image_url = null;
    return profileData;
  }

  profileData.profile_image_url = data.signedUrl;

  return profileData;
};

// Elimina una imagen del bucket privado
const deleteProfileImage = async (imagePath) => {
  if (
    !imagePath ||
    typeof imagePath !== 'string' ||
    imagePath.startsWith('/uploads/profile-images/')
  ) {
    return;
  }

  const { error } = await supabase.storage
    .from(bucket)
    .remove([imagePath]);

  if (error) {
    console.error('Error al eliminar imagen:', error.message);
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

    const profileData = await getProfileData(user);

    return res.status(200).json({
      success: true,
      message: 'Perfil obtenido correctamente',
      data: profileData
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

    const oldImagePath = user.profile_image_url;

    // Subir la nueva imagen al bucket privado
    if (req.file) {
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

      newImagePath = `${req.user.id}/${randomUUID()}${extension}`;

      const { error } = await supabase.storage
        .from(bucket)
        .upload(newImagePath, req.file.buffer, {
          contentType: req.file.mimetype,
          upsert: false
        });

      if (error) {
        throw error;
      }

      // Guardamos la ruta interna, no la URL temporal
      updates.profile_image_url = newImagePath;
    }

    // Si se solicitó eliminar la foto
    if (removeImage === 'true') {
      updates.profile_image_url = null;
    }

    await user.update(updates);
    databaseUpdated = true;

    // Eliminar la imagen anterior después de actualizar la BD
    if (req.file || removeImage === 'true') {
      if (oldImagePath) {
        await deleteProfileImage(oldImagePath);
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

    const profileData = await getProfileData(updatedUser);

    return res.status(200).json({
      success: true,
      message: 'Perfil actualizado correctamente',
      data: profileData
    });

  } catch (error) {
    console.error('Error al actualizar perfil:', error);

    // Si falló la actualización de la BD, limpiar la imagen nueva
    if (newImagePath && !databaseUpdated) {
      await deleteProfileImage(newImagePath);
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
const { body, validationResult } = require('express-validator');

const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('El nombre es obligatorio'),

  body('email')
    .trim()
    .isEmail()
    .withMessage('El formato del correo electrónico no es válido'),

  body('password')
    .isString()
    .bail()
    .isLength({ min: 8 })
    .withMessage('La contraseña debe tener al menos 8 caracteres'),

  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const formattedErrors = errors.array().map(error => ({
        field: error.path,
        message: error.msg
      }));

      return res.status(400).json({
        success: false,
        message: formattedErrors[0].message,
        errors: formattedErrors
      });
    }

    next();
  }
];

module.exports = registerValidator;
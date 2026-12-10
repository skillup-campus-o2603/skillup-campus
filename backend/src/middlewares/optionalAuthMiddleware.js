const jwt = require('jsonwebtoken');

const optionalAuthMiddleware = (req, res, next) => {
  const authorization = req.headers.authorization;

  // Si no hay token, continuar como visitante.
  if (!authorization) {
    return next();
  }

  // Si se envía un token, debe tener formato Bearer.
  if (!/^Bearer\s+\S+$/i.test(authorization)) {
    return res.status(401).json({
      success: false,
      message: 'Formato de token inválido'
    });
  }

  const token = authorization.split(/\s+/)[1];

  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET no configurado');
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ['HS256'] }
    );

    if (!decoded.id || typeof decoded.role !== 'string') {
      return res.status(401).json({
        success: false,
        message: 'Token inválido'
      });
    }

    req.user = {
      id: decoded.id,
      role: decoded.role
    };

    next();

  } catch (error) {
    if (error.message === 'JWT_SECRET no configurado') {
      console.error(error.message);

      return res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Token inválido o expirado'
    });
  }
};

module.exports = optionalAuthMiddleware;
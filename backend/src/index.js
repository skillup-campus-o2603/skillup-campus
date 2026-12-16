require('dotenv').config();

const express = require('express');
const cors = require('cors');
const sequelize = require('./config/database');

const app = express();

const PORT = process.env.PORT || 3001;

const courseRoutes = require('./routes/courseRoutes');
const authRoutes = require('./routes/authRoutes');
const authMiddleware = require('./middlewares/authMiddleware');
const roleMiddleware = require('./middlewares/roleMiddleware');
const categoryRoutes = require('./routes/categoryRoutes');
const levelRoutes = require('./routes/levelRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const adminRoutes = require('./routes/adminRoutes');
const moduleRoutes = require('./routes/moduleRoutes');
const lessonRoutes = require('./routes/lessonRoutes');
const profileRoutes = require('./routes/profileRoutes');

const allowedOrigins = [
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Permitir solicitudes sin origen, como algunas herramientas de prueba.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    const error = new Error('Origen no autorizado por CORS');
    error.status = 403;

    return callback(error);
  }
}));

app.use(express.json());

// Rutas de cursos
app.use('/api/courses', courseRoutes);
// Rutas de autenticación
app.use('/api/auth', authRoutes);
// Rutas de categorías
app.use('/api/categories', categoryRoutes);
// Rutas de niveles
app.use('/api/levels', levelRoutes);
// Rutas de inscripciones
app.use('/api/enrollments', enrollmentRoutes);
// Dashboard del estudiante
app.use('/api/dashboard', dashboardRoutes);
// Rutas Admin
app.use('/api/admin', adminRoutes);
app.use('/api', moduleRoutes);
app.use('/api', lessonRoutes);
// Rutas del perfil del usuario
app.use('/api/profile', profileRoutes);

// Ruta inicial
app.get('/', (req, res) => {
  res.json({
    message: 'API de SkillUp Campus funcionando correctamente'
  });
});

// Verificar el estado del servidor
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok'
  });
});

// Manejo de rutas inexistentes
app.use((req, res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
});

// Middleware global de manejo de errores
app.use((err, req, res, next) => {
  console.error('Error no controlado:', err);

  // Si ya se enviaron encabezados, delegar el error a Express.
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.status || err.statusCode || 500;

  const message = statusCode >= 500
    ? 'Error interno del servidor'
    : err.message || 'Ocurrió un error en la solicitud';

  res.status(statusCode).json({
    success: false,
    message,
    error: message,
    ...(process.env.NODE_ENV === 'development' && {
      detalles: err.message
    })
  });
});

// Verificar conexión con PostgreSQL
async function iniciarServidor() {
  try {
    await sequelize.authenticate();

    console.log('Conexión a PostgreSQL establecida correctamente');

    app.listen(PORT, () => {
      console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error('Error al conectar con PostgreSQL:', error.message);
    process.exit(1);
  }
}

iniciarServidor();
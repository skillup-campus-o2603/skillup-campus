const { Sequelize } = require('sequelize');

const useSupabase = process.env.DB_PROVIDER === 'supabase';

const sequelize = new Sequelize(
  useSupabase ? 'postgres' : process.env.DB_NAME,
  useSupabase
    ? process.env.SUPABASE_DB_USER
    : process.env.DB_USER,
  useSupabase
    ? process.env.SUPABASE_DB_PASSWORD
    : process.env.DB_PASSWORD,
  {
    host: useSupabase
      ? process.env.SUPABASE_DB_HOST
      : process.env.DB_HOST,
    port: Number(
      useSupabase
        ? process.env.SUPABASE_DB_PORT || 5432
        : process.env.DB_PORT || 5432
    ),
    dialect: 'postgres',
    logging: false,
    ...(useSupabase && {
      dialectOptions: {
        ssl: {
          require: true,
          rejectUnauthorized: false,
        },
      },
    }),
  }
);

module.exports = sequelize;
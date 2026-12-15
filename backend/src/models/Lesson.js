const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Lesson = sequelize.define('Lesson', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },

  module_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'modules',
      key: 'id'
    }
  },

  title: {
    type: DataTypes.STRING(150),
    allowNull: false
  },

  content: {
    type: DataTypes.TEXT,
    allowNull: false
  },

  media_url: {
    type: DataTypes.TEXT,
    allowNull: true
  },

  duration_minutes: {
    type: DataTypes.INTEGER,
    allowNull: true,
    validate: {
      min: 1
    }
  },

  position: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1
    }
  }
}, {
  tableName: 'lessons',
  timestamps: false
});

module.exports = Lesson;
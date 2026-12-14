// Sequelize model = JS description of the `users` table. The real schema (constraints, indexes)
// is created by the migrations; models only map rows <-> objects.
import { DataTypes } from 'sequelize';
import sequelize from '../../db/sequelize.js';

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: { type: DataTypes.STRING(255), allowNull: false },
    passwordHash: { type: DataTypes.STRING(100), allowNull: false },
    role: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'customer' },
  },
  { tableName: 'users' },
);

export default User;

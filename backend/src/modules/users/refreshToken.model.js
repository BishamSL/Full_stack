import { DataTypes } from 'sequelize';
import sequelize from '../../db/sequelize.js';

const RefreshToken = sequelize.define(
  'RefreshToken',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    userId: { type: DataTypes.UUID, allowNull: false },
    familyId: { type: DataTypes.UUID, allowNull: false },
    tokenHash: { type: DataTypes.CHAR(64), allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    usedAt: { type: DataTypes.DATE },
    revokedAt: { type: DataTypes.DATE },
  },
  { tableName: 'refresh_tokens' },
);

export default RefreshToken;

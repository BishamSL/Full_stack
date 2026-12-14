import { DataTypes } from 'sequelize';
import sequelize from '../../db/sequelize.js';

export const Order = sequelize.define(
  'Order',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    userId: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'pending' },
    total: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  },
  { tableName: 'orders' },
);

export const OrderItem = sequelize.define(
  'OrderItem',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    orderId: { type: DataTypes.UUID, allowNull: false },
    productId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(200), allowNull: false },
    unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
    lineTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  },
  { tableName: 'order_items' },
);

// One-to-many: an order has many lines. This enables `include` (a SQL JOIN).
// constraints:false because the foreign key already exists from the migration.
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', constraints: false });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', constraints: false });

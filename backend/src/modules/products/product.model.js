import { DataTypes } from 'sequelize';
import sequelize from '../../db/sequelize.js';

const Product = sequelize.define(
  'Product',
  {
    id: { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
    name: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
    // DECIMAL columns come back from pg as strings ("19.99") to avoid float rounding;
    // the repository converts them to numbers for the API.
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    category: { type: DataTypes.STRING(100) },
  },
  { tableName: 'products' },
);

export default Product;

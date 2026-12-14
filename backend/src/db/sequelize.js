// One Sequelize instance = one connection pool shared by the whole process.
// Every query is parameterized by Sequelize, so user input can never become SQL (no SQL injection).
import { Sequelize } from 'sequelize';
import env from '../config/env.js';

const { host, port, user, password, name, logging } = env.db;

const sequelize = new Sequelize(name, user, password, {
  host,
  port,
  dialect: 'postgres',
  logging: logging ? console.log : false,
  // Pool: at most 10 connections per Node process. Many processes x 10 can exhaust Postgres
  // (max_connections defaults to 100) — that is why Lambda/ASG setups later use RDS Proxy.
  pool: { max: 10, min: 0, idle: 10_000, acquire: 15_000 },
  define: {
    underscored: true, // createdAt in JS <-> created_at in SQL
    timestamps: true,
  },
});

export default sequelize;

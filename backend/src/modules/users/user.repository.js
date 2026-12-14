// PostgreSQL storage (Sequelize). Same function signatures and return shape as the old in-memory
// version, so user.service.js did not change.
import { UniqueConstraintError } from 'sequelize';
import AppError from '../../utils/AppError.js';
import User from './user.model.js';

const toUser = (row) =>
  row && {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
  };

export async function create({ name, email, passwordHash, role = 'customer' }) {
  try {
    const row = await User.create({ name, email: email.toLowerCase(), passwordHash, role });
    return toUser(row);
  } catch (err) {
    // The UNIQUE index on lower(email) is the real guarantee: it also covers two simultaneous
    // registrations that both passed the service's "email free?" check.
    if (err instanceof UniqueConstraintError) throw new AppError(409, 'Email already registered');
    throw err;
  }
}

// Emails are stored lowercase, and the unique index is on lower(email).
export async function findByEmail(email) {
  return toUser(await User.findOne({ where: { email: email.toLowerCase() } }));
}

export async function findById(id) {
  return toUser(await User.findByPk(id));
}

export async function update(id, changes) {
  const [count, rows] = await User.update(changes, { where: { id }, returning: true });
  return count === 0 ? null : toUser(rows[0]);
}

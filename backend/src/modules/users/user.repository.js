// In-memory storage. Replaced by PostgreSQL on Week 1 Day 5 — keep the same function
// signatures so the service layer does not change. Data is lost on restart.
import { randomUUID } from 'node:crypto';

const users = new Map(); // id -> user

export async function create({ name, email, passwordHash, role = 'customer' }) {
  const user = {
    id: randomUUID(),
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    createdAt: new Date().toISOString(),
  };
  users.set(user.id, user);
  return user;
}

export async function findByEmail(email) {
  const needle = email.toLowerCase();
  for (const user of users.values()) {
    if (user.email === needle) return user;
  }
  return null;
}

export async function findById(id) {
  return users.get(id) || null;
}

export async function update(id, changes) {
  const user = users.get(id);
  if (!user) return null;
  Object.assign(user, changes);
  return user;
}

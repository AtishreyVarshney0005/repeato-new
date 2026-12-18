import 'dotenv/config';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from './db.js';

const credentials = z.object({
  name: z.string().trim().min(2).max(120).default('Repeato Admin'),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
});

const parsed = credentials.safeParse({
  name: process.env.ADMIN_NAME || 'Repeato Admin',
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
});
if (!parsed.success) {
  throw new Error('Set a valid ADMIN_EMAIL and an ADMIN_PASSWORD of 8–128 characters in the backend environment.');
}

const { name, password } = parsed.data;
const email = parsed.data.email.toLowerCase();
const passwordHash = await bcrypt.hash(password, 12);
const connection = await pool.getConnection();

try {
  await connection.beginTransaction();
  const [existing] = await connection.execute(
    'SELECT id FROM users WHERE email = ? LIMIT 1 FOR UPDATE',
    [email],
  );
  const userId = existing[0]?.id || crypto.randomUUID();

  if (existing.length) {
    await connection.execute(
      "UPDATE users SET name = ?, password_hash = ?, role = 'admin', status = 'active' WHERE id = ?",
      [name, passwordHash, userId],
    );
  } else {
    await connection.execute(
      "INSERT INTO users (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, 'admin', 'active')",
      [userId, name, email, passwordHash],
    );
  }

  await connection.execute(
    'INSERT INTO audit_logs (id, actor_id, action, target) VALUES (?, ?, ?, ?)',
    [crypto.randomUUID(), userId, 'admin.provision', email],
  );
  await connection.commit();
  console.info(`Admin account provisioned for ${email}.`);
} catch (error) {
  await connection.rollback();
  throw error;
} finally {
  connection.release();
  await pool.end();
}

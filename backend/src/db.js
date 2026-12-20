import { readFileSync, statSync } from 'node:fs';
import mysql from 'mysql2/promise';

const required = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
}
if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long');
}

const dbSslCa = process.env.DB_SSL_CA?.trim();
if (dbSslCa && !statSync(dbSslCa).isFile()) {
  throw new Error('DB_SSL_CA must point to a CA certificate file, not a directory');
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME,
  ssl: dbSslCa ? { ca: readFileSync(dbSslCa) } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  dateStrings: true,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});

import { Pool, PoolClient } from 'pg';
import path from 'path';

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'restaurant_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export const query = (text: string, params?: any[]) => {
  return pool.query(text, params);
};

export const getClient = () => {
  return pool.connect();
};

export const beginTransaction = async () => {
  const client = await getClient();
  await client.query('BEGIN');
  return client;
};

export const commit = async (client: PoolClient) => {
  await client.query('COMMIT');
  client.release();
};

export const rollback = async (client: PoolClient) => {
  await client.query('ROLLBACK');
  client.release();
};

export const closePool = () => {
  return pool.end();
};

export default pool;

import { createClient, type Client } from '@libsql/client';

let cachedClient: Client | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL);
}

export function getDb(): Client {
  if (!process.env.TURSO_DATABASE_URL) {
    throw new Error('TURSO_DATABASE_URL is not configured.');
  }

  if (!cachedClient) {
    cachedClient = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }

  return cachedClient;
}

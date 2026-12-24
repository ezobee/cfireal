import crypto from 'node:crypto';
import type { HandlerEvent, HandlerResponse } from '@netlify/functions';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Token',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
};

export function json(statusCode: number, payload: unknown): HandlerResponse {
  return {
    statusCode,
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  };
}

export function handleOptions(): HandlerResponse {
  return {
    statusCode: 204,
    headers: JSON_HEADERS,
    body: '',
  };
}

export function parseJsonBody<T>(event: HandlerEvent): T | null {
  if (!event.body) return null;
  try {
    return JSON.parse(event.body) as T;
  } catch {
    return null;
  }
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isAdminAuthorized(event: HandlerEvent): boolean {
  const configuredToken = process.env.ADMIN_API_TOKEN;
  if (!configuredToken) return false;

  const authHeader = event.headers.authorization || event.headers.Authorization;
  const xAdminToken = event.headers['x-admin-token'] || event.headers['X-Admin-Token'];
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  return (
    (bearer.length > 0 && safeEqual(bearer, configuredToken)) ||
    (typeof xAdminToken === 'string' && xAdminToken.length > 0 && safeEqual(xAdminToken, configuredToken))
  );
}

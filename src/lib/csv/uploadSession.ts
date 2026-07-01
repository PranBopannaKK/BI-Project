import { UploadSession } from './types';

// ENHANCEMENT: Scheduled ingestion — replace this in-memory store with Redis
// (already imported via @/lib/cache) and add a /api/cron/ingest route that
// polls an S3 bucket or Google Drive folder on a schedule, processing new
// CSV files automatically without user interaction.

const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes

/** Module-level store — survives across requests in the same Node process */
const sessions = new Map<string, UploadSession>();

/**
 * Generate a random session token (URL-safe, 24 hex chars).
 */
function makeToken(): string {
  return Array.from({ length: 24 }, () =>
    Math.floor(Math.random() * 16).toString(16)
  ).join('');
}

/**
 * Persist raw rows + auto-mappings for a pending upload.
 * Returns the session token the client should send back on confirm.
 *
 * @param session - Upload session data to store
 * @returns Opaque session token string
 */
export function storeSession(session: Omit<UploadSession, 'expiresAt'>): string {
  const token = makeToken();
  sessions.set(token, { ...session, expiresAt: Date.now() + SESSION_TTL_MS });
  // Opportunistically evict expired sessions to avoid memory leaks
  evictExpired();
  return token;
}

/**
 * Retrieve a stored session by token.
 * Returns null if the token is unknown or has expired.
 *
 * @param token - Session token returned by storeSession
 */
export function getSession(token: string): UploadSession | null {
  const s = sessions.get(token);
  if (!s) return null;
  if (Date.now() > s.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return s;
}

/**
 * Delete a session after a successful import to free memory immediately.
 *
 * @param token - Session token to remove
 */
export function deleteSession(token: string): void {
  sessions.delete(token);
}

function evictExpired(): void {
  const now = Date.now();
  for (const [key, val] of sessions.entries()) {
    if (now > val.expiresAt) sessions.delete(key);
  }
}

import type { AdminSession } from "./types";

export const SESSION_KEY = "koperasi-admin-session";
const COOKIE_MAX_AGE = 60 * 60 * 24; // 24 hours

function readCookieSession(): AdminSession | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${SESSION_KEY}=([^;]*)`)
  );
  if (!match) return null;
  try {
    return JSON.parse(decodeURIComponent(match[1])) as AdminSession;
  } catch {
    return null;
  }
}

function writeCookieSession(session: AdminSession): void {
  const value = encodeURIComponent(JSON.stringify(session));
  document.cookie = `${SESSION_KEY}=${value}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
}

function clearCookieSession(): void {
  document.cookie = `${SESSION_KEY}=; path=/; max-age=0; SameSite=Lax`;
}

export function getSession(): AdminSession | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      return JSON.parse(raw) as AdminSession;
    }
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
  }

  const fromCookie = readCookieSession();
  if (fromCookie) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(fromCookie));
    return fromCookie;
  }

  return null;
}

export function setSession(session: AdminSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  writeCookieSession(session);
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
  clearCookieSession();
}

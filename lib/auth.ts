// Auth prototipe berbasis localStorage — cukup untuk demo hackathon.
// Untuk produksi, ganti dengan backend + session sungguhan.

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  koperasiName?: string;
  passwordHash: string;
  createdAt: number;
}

const USERS_KEY = "koperasi-map-admins-v1";
const SESSION_KEY = "koperasi-map-session-v1";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text)
  );
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function loadUsers(): AdminUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // abaikan data korup
  }
  return [];
}

function saveUsers(users: AdminUser[]) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

export async function registerAdmin(input: {
  name: string;
  email: string;
  password: string;
  koperasiName?: string;
}): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim()) return { ok: false, error: "Nama wajib diisi." };
  if (!/^\S+@\S+\.\S+$/.test(email))
    return { ok: false, error: "Format email tidak valid." };
  if (input.password.length < 6)
    return { ok: false, error: "Password minimal 6 karakter." };

  const users = loadUsers();
  if (users.some((u) => u.email === email))
    return { ok: false, error: "Email sudah terdaftar. Silakan login." };

  const user: AdminUser = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    name: input.name.trim(),
    email,
    koperasiName: input.koperasiName?.trim() || undefined,
    passwordHash: await sha256(input.password),
    createdAt: Date.now(),
  };
  saveUsers([...users, user]);
  window.localStorage.setItem(SESSION_KEY, user.id);
  return { ok: true };
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<AuthResult> {
  const users = loadUsers();
  const user = users.find((u) => u.email === email.trim().toLowerCase());
  if (!user) return { ok: false, error: "Email belum terdaftar." };
  if (user.passwordHash !== (await sha256(password)))
    return { ok: false, error: "Password salah." };
  window.localStorage.setItem(SESSION_KEY, user.id);
  return { ok: true };
}

export function currentAdmin(): AdminUser | null {
  if (typeof window === "undefined") return null;
  const id = window.localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  return loadUsers().find((u) => u.id === id) ?? null;
}

export function logoutAdmin() {
  window.localStorage.removeItem(SESSION_KEY);
}

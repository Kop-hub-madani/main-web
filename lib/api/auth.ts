import { apiFetch } from "./client";
import { clearSession, getSession, setSession } from "./session";
import type { AdminSession, TokenResponse, UserProfile } from "./types";

export { clearSession, getSession, setSession };

export async function login(input: {
  nik: string;
  password: string;
  koperasi_ref: string;
}): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/api/v1/auth/login", {
    method: "POST",
    body: input,
    skipAuthRedirect: true,
  });
}

export async function getMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/api/v1/auth/me");
}

export async function isOperator(koperasiRef: string): Promise<boolean> {
  try {
    await apiFetch(
      `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}/setoran/pending?limit=1&offset=0`,
      { skipAuthRedirect: true }
    );
    return true;
  } catch (err) {
    if (err && typeof err === "object" && "status" in err) {
      const status = (err as { status: number }).status;
      if (status === 403) return false;
    }
    throw err;
  }
}

export function sessionFromToken(token: TokenResponse): AdminSession {
  return {
    access_token: token.access_token,
    koperasi_ref: token.koperasi_ref,
    anggota_ref: token.anggota_ref,
    nama: token.nama,
    status_keanggotaan: token.status_keanggotaan,
  };
}

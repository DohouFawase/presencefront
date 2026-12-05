export type AuthUserRole = "admin" | "hr" | "employee";

export interface AuthUser {
  uuid: string;
  name: string;
  last_name: string;
  job_title?: string | null;
  hired_at?: string | null;
  email: string;
  phone?: string | null;
  address?: string | null;
  birth_date?: string | null;
  photo_url?: string | null;
  department_id?: string | null;
  department?: { uuid: string; name: string } | null;
  role: AuthUserRole;
  is_active: boolean;
  email_verified_at: string | null;
  last_login_at: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginApiResponse {
  message: string;
  user: AuthUser;
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthLoginResponse {
  message: string;
  user: AuthUser;
  expires_in: number;
}

export interface AuthSession {
  user: AuthUser;
  expiresAt: number;
}

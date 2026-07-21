export interface User {
  id?: number;
  username?: string;
  email?: string;
  password?: string;
  nom?: string;
  prenom?: string;
  role: 'admin' | 'employe';
  employe_id?: number;
  actif?: boolean;
  created_at?: Date;
  updated_at?: Date;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
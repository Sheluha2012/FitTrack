
import { api } from './client'

export interface AuthUser {
  id: number
  email: string
  displayName: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  displayName: string
}

export interface AuthResponse extends AuthUser {
  token: string
}

export async function loginRequest(
  data: LoginRequest,
): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/auth/login', data)
  return response.data
}

export async function registerRequest(
  data: RegisterRequest,
): Promise<AuthUser> {
  const response = await api.post<AuthUser>('/auth/register', data)
  return response.data
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await api.get<AuthUser>('/users/me')
  return response.data
}

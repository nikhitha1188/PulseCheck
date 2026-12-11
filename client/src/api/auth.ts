import { apiClient } from './client'
import type { AuthResponse } from '../types/api'

export interface RegisterInput {
  name: string
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export const register = async (input: RegisterInput): Promise<AuthResponse> =>
  (await apiClient.post<AuthResponse>('/auth/register', input)).data

export const login = async (input: LoginInput): Promise<AuthResponse> =>
  (await apiClient.post<AuthResponse>('/auth/login', input)).data

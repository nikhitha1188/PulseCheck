import { apiClient } from './client'
import type { DashboardResponse } from '../types/api'

export const getDashboard = async (rangeDays = 30): Promise<DashboardResponse> =>
  (await apiClient.get<DashboardResponse>('/dashboard', { params: { rangeDays } })).data

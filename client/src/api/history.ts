import { apiClient } from './client'
import type { CheckHistoryResponse } from '../types/api'

export interface CheckHistoryParams {
  page?: number
  limit?: number
  from?: string
  to?: string
}

export const getMonitorHistory = async (
  id: string,
  params: CheckHistoryParams = { page: 1, limit: 100 },
): Promise<CheckHistoryResponse> =>
  (
    await apiClient.get<CheckHistoryResponse>(
      `/monitors/${encodeURIComponent(id)}/checks`,
      { params },
    )
  ).data

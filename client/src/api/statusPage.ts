import { apiClient } from './client'
import type { PublicStatusResponse, StatusPageSettings } from '../types/api'

export const getStatusPageSettings = async (): Promise<StatusPageSettings> =>
  (await apiClient.get<StatusPageSettings>('/status-page/me')).data

export const updateStatusPageSettings = async (enabled: boolean): Promise<StatusPageSettings> =>
  (await apiClient.patch<StatusPageSettings>('/status-page/me', { enabled })).data

export const getPublicStatusPage = async (slug: string): Promise<PublicStatusResponse> =>
  (await apiClient.get<PublicStatusResponse>(`/public/status/${encodeURIComponent(slug)}`))
    .data

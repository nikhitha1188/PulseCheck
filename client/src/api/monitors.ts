import { apiClient } from './client'
import type {
  CreateMonitorInput,
  MonitorListResponse,
  MonitorResponse,
  UpdateMonitorInput,
} from '../types/api'

export const getMonitors = async (page = 1, limit = 100): Promise<MonitorListResponse> =>
  (await apiClient.get<MonitorListResponse>('/monitors', { params: { page, limit } })).data

export const getMonitor = async (id: string): Promise<MonitorResponse> =>
  (await apiClient.get<MonitorResponse>(`/monitors/${encodeURIComponent(id)}`)).data

export const createMonitor = async (input: CreateMonitorInput): Promise<MonitorResponse> =>
  (await apiClient.post<MonitorResponse>('/monitors', input)).data

export const updateMonitor = async (
  id: string,
  input: UpdateMonitorInput,
): Promise<MonitorResponse> =>
  (await apiClient.patch<MonitorResponse>(`/monitors/${encodeURIComponent(id)}`, input)).data

export const deleteMonitor = async (id: string): Promise<void> => {
  await apiClient.delete(`/monitors/${encodeURIComponent(id)}`)
}

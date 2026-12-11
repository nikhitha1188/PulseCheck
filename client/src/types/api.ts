export interface AuthUser {
  id: string
  name: string
  email: string
}

export interface AuthResponse {
  user: AuthUser
  token: string
}

export interface Monitor {
  _id: string
  name: string
  url: string
  state: 'active' | 'paused'
  isPublic: boolean
  createdAt: string
  updatedAt: string
}

export interface MonitorSummary {
  id: string
  name: string
  state: 'active' | 'paused'
  url?: string
  isPublic: boolean
  latestCheck: MonitorCheckSummary | null
  uptimePercentage: number | null
  averageResponseTimeMs: number | null
  checksCount: number
}

export interface MonitorCheckSummary {
  checkedAt: string
  statusCode: number | null
  responseTimeMs: number | null
  isUp: boolean
}

export interface MonitorCheck extends MonitorCheckSummary {
  failureCategory: 'timeout' | 'network' | 'http' | null
}

export interface MonitorListResponse {
  monitors: Monitor[]
  page: number
  limit: number
  total: number
}

export interface MonitorResponse {
  monitor: Monitor
}

export interface DashboardResponse {
  rangeDays: number
  monitors: MonitorSummary[]
}

export interface CheckHistoryResponse {
  monitorId: string
  page: number
  limit: number
  total: number
  checks: MonitorCheck[]
}

export interface StatusPageSettings {
  enabled: boolean
  slug: string
}

export interface PublicStatusResponse {
  name: string
  updatedAt: string
  monitors: MonitorSummary[]
}

export interface CreateMonitorInput {
  name: string
  url: string
  isPublic: boolean
}

export type UpdateMonitorInput = Partial<CreateMonitorInput> & {
  state?: 'active' | 'paused'
}

export interface ApiErrorResponse {
  error?: {
    code?: string
    message?: string
  }
}

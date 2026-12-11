import axios from 'axios'

/**
 * Centralized Axios API instance for Parkly.
 * Configured for Laravel Sanctum SPA authentication.
 */
const AUTH_TOKEN_KEY = 'parkly_auth_token'

export function getAuthToken() {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_KEY) : null
  } catch {
    return null
  }
}

export function setAuthToken(token) {
  try {
    if (typeof window === 'undefined') return
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_KEY, token)
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_KEY)
    }
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:8000'),
  timeout: 60000,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

api.interceptors.request.use((config) => {
  const token = getAuthToken()
  if (token && config.headers && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// CSRF initialization
let csrfPromise = null

function hasXsrfCookie() {
  return typeof document !== 'undefined' && /(?:^|;\s*)XSRF-TOKEN=/.test(document.cookie)
}

export async function ensureCsrf(force = false) {
  if (force || !hasXsrfCookie()) {
    csrfPromise = null
  }
  if (!csrfPromise) {
    csrfPromise = api.get('/sanctum/csrf-cookie').catch((err) => {
      csrfPromise = null
      throw err
    })
  }

  return csrfPromise
}

// Auto-recover from "CSRF token mismatch" (419): refresh cookie and retry once
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config
    if (error.response?.status === 419 && config && !config.__csrfRetried) {
      config.__csrfRetried = true
      csrfPromise = null
      await ensureCsrf(true)
      return api(config)
    }
    return Promise.reject(error)
  },
)

// Reset CSRF tracker
export function resetCsrf() {
  csrfPromise = null
}

/**
 * Helper for Location and Vehicle Type APIs.
 */
async function request(endpoint) {
  const response = await api.get(`/api${endpoint}`)
  const result = response.data

  if (!response.data || !response.data.success) {
    throw new Error(result?.message || 'Something went wrong.')
  }

  return result.data
}

// Location APIs
export const getDivisions = () => {
  return request('/locations?type=division')
}

export const getDistricts = (divisionId) => {
  return request(`/locations?type=district&parent_id=${encodeURIComponent(divisionId)}`)
}

export const getUpazilas = (districtId) => {
  return request(`/locations?type=thana&parent_id=${encodeURIComponent(districtId)}`)
}

// Vehicle Type API
export const getVehicleTypes = () => {
  return request('/vehicle-types')
}

// Default Axios export for Authentication and other API requests
export default api

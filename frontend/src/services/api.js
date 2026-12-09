import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function extractErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (err?.response?.data?.error) {
    return err.response.data.error
  }
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out while contacting the backend server.'
  }
  if (err?.message === 'Network Error' || !err?.response) {
    return 'Cannot connect to the Flask backend server. Verify that the backend is running on port 5000.'
  }
  return err.message || fallback
}

export const getHealth = async () => (await api.get('/health')).data

export const predictSMS = async (message) =>
  (await api.post('/predict', { message })).data

export const getStats = async () => (await api.get('/stats')).data

export const getHistory = async (params = {}) =>
  (await api.get('/history', { params })).data

export const exportHistoryCSV = async (params = {}) => {
  const response = await api.get('/history', {
    params: { ...params, export: 'csv' },
    responseType: 'blob',
  })
  return response.data
}

export const clearHistory = async () =>
  (await api.delete('/history', { params: { confirm: true } })).data

export const getDatasetInfo = async () => (await api.get('/dataset/info')).data

export const getDatasetPreview = async (params = {}) =>
  (await api.get('/dataset/preview', { params })).data

export const uploadDatasetCSV = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return (
    await api.post('/dataset/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    })
  ).data
}

export const trainModel = async (source = 'staged') =>
  (
    await api.post(
      '/model/train',
      { source, confirm: true },
      { timeout: 120000 }
    )
  ).data

export const getModelPerformance = async () =>
  (await api.get('/model/performance')).data

export const getAnalytics = async () => (await api.get('/analytics')).data

export default api

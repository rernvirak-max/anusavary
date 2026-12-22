import { api, apiBaseUrl, unwrapRecord } from '@/services/api'
import { photoRouteId } from '@/services/photos'

export function originalDownloadUrl(photo) {
  const id = photoRouteId(photo)
  if (!id) return ''
  return `${apiBaseUrl}/api/photos/${id}/original?download=1`
}

export async function startZipDownload(photoIds) {
  const { data } = await api.post('/api/downloads', { photo_ids: photoIds })
  return unwrapRecord(data) || data
}

export async function getZipDownload(id) {
  const { data } = await api.get(`/api/downloads/${id}`)
  return unwrapRecord(data) || data
}

export function zipTooLargeMessage(error) {
  if (
    error?.response?.status === 422 &&
    error.response?.data?.code === 'zip_too_large'
  ) {
    return 'Too many photos - split the selection (max 200 photos / 2 GB)'
  }
  return ''
}

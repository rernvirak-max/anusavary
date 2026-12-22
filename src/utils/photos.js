export function photoId(photo) {
  return String(photo?.uuid || photo?.id || '')
}

export function photoThumb(photo) {
  return photo?.thumb_url || photo?.thumbUrl || photo?.web_url || ''
}

export function photoWeb(photo) {
  return photo?.web_url || photo?.webUrl || photoThumb(photo)
}

export function photoDate(photo) {
  return (
    photo?.taken_start ||
    photo?.takenStart ||
    photo?.date ||
    photo?.created_at ||
    ''
  )
}

export function photoDateLabel(photo) {
  if (photo?.date_label) return photo.date_label
  const raw = photoDate(photo)
  if (!raw) return 'Undated'
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return String(raw)
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

function groupKey(photo, density) {
  const raw = photoDate(photo)
  if (!raw) return 'Undated'
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return 'Undated'
  if (density === 'years') return String(date.getFullYear())
  if (density === 'months') {
    return date.toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric'
    })
  }
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

export function groupPhotos(photos, density) {
  const groups = []
  const index = new Map()
  for (const photo of photos) {
    const key = groupKey(photo, density)
    if (!index.has(key)) {
      const group = { key, label: key, photos: [] }
      index.set(key, group)
      groups.push(group)
    }
    index.get(key).photos.push(photo)
  }
  return groups
}

export function columnsForDensity(density, width) {
  if (density === 'years') return width >= 1024 ? 4 : 2
  if (density === 'months') {
    if (width >= 1440) return 6
    if (width >= 820) return 5
    return 3
  }
  if (width >= 1440) return 8
  if (width >= 820) return 6
  return 4
}

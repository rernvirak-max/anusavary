export function photoId(photo) {
  return String(photo?.uuid || photo?.id || '')
}

export function photoProcessing(photo) {
  return String(
    photo?.processing_status || photo?.processingStatus || 'ready'
  ).toLowerCase()
}

export function photoNeedsPlaceholder(photo) {
  return ['pending', 'processing', 'failed'].includes(photoProcessing(photo))
}

export function photoThumb(photo) {
  if (photoNeedsPlaceholder(photo)) return ''
  return photo?.thumb_url || photo?.thumbUrl || photo?.web_url || ''
}

export function photoWeb(photo) {
  if (photoNeedsPlaceholder(photo)) return ''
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
      const group = { key, label: key, photos: [], places: new Set() }
      index.set(key, group)
      groups.push(group)
    }
    const group = index.get(key)
    group.photos.push(photo)
    const place = photo?.place?.name || photo?.place_name
    if (place) group.places.add(place)
  }
  return groups.map(group => ({
    ...group,
    count: group.photos.length,
    subtitle: [
      group.places.size ? [...group.places].slice(0, 2).join(', ') : '',
      group.photos.length === 1 ? '1 photo' : `${group.photos.length} photos`
    ]
      .filter(Boolean)
      .join(' · ')
  }))
}

export function memoryCards(photos) {
  const today = new Date()
  const onThisDay = photos.filter(photo => {
    const raw = photoDate(photo)
    if (!raw) return false
    const date = new Date(raw)
    return (
      !Number.isNaN(date.getTime()) &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate() &&
      date.getFullYear() !== today.getFullYear()
    )
  })
  if (onThisDay.length) {
    return [
      {
        id: 'on-this-day',
        title: 'On this day',
        subtitle:
          onThisDay.length === 1 ? '1 photo' : `${onThisDay.length} photos`,
        photo: onThisDay[0]
      }
    ]
  }
  return groupPhotos(photos, 'months')
    .slice(0, 6)
    .map(group => ({
      id: group.key,
      title: group.label,
      subtitle: group.subtitle,
      photo: group.photos[0]
    }))
}

export function photoAspect(photo) {
  const width = Number(photo?.width)
  const height = Number(photo?.height)
  if (width > 0 && height > 0) return width / height
  return 1
}

export function justifyRows(
  photos,
  containerWidth,
  targetHeight = 168,
  gap = 4
) {
  if (!containerWidth || !photos.length) return []
  const rows = []
  let row = []
  let aspectSum = 0

  const flush = last => {
    if (!row.length) return
    const gaps = gap * (row.length - 1)
    const rawWidth = aspectSum * targetHeight
    const scale = last ? 1 : (containerWidth - gaps) / Math.max(rawWidth, 1)
    rows.push(
      row.map(item => ({
        photo: item.photo,
        width: item.aspect * targetHeight * scale,
        height: targetHeight * scale
      }))
    )
    row = []
    aspectSum = 0
  }

  for (const photo of photos) {
    const aspect = photoAspect(photo)
    row.push({ photo, aspect })
    aspectSum += aspect
    const width = aspectSum * targetHeight + gap * (row.length - 1)
    if (width >= containerWidth) flush(false)
  }
  flush(true)
  return rows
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

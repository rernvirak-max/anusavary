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

export function photoStream(photo) {
  return photo?.stream_url || photo?.streamUrl || photo?.original_url || ''
}

export function photoDate(photo) {
  if (photo?.date_precision === 'unknown') return ''
  return photo?.taken_start || photo?.takenStart || photo?.date || ''
}

export function isApproximateDate(photo) {
  const precision = photo?.date_precision
  return (
    Boolean(photo?.date_approximate) ||
    ['circa', 'decade', 'year', 'month'].includes(precision)
  )
}

export function photoYear(photo) {
  if (photo?.date_precision === 'unknown') return null
  const raw = photoDate(photo)
  if (!raw) return null
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return null
  const year = date.getFullYear()
  return photo?.date_precision === 'circa' ? year + 1 : year
}

export function photoSortTime(photo) {
  const year = photoYear(photo)
  if (year == null) return null
  const raw = photoDate(photo)
  const date = new Date(raw)
  if (photo?.date_precision === 'circa' && !Number.isNaN(date.getTime())) {
    return Date.UTC(year, date.getMonth(), date.getDate())
  }
  const time = date.getTime()
  return Number.isNaN(time) ? Date.UTC(year, 0, 1) : time
}

export function sortPhotosNewest(photos) {
  return [...photos].sort((a, b) => {
    const at = photoSortTime(a)
    const bt = photoSortTime(b)
    if (at == null && bt == null) return 0
    if (at == null) return 1
    if (bt == null) return -1
    if (bt !== at) return bt - at
    const aApprox = isApproximateDate(a) ? 1 : 0
    const bApprox = isApproximateDate(b) ? 1 : 0
    return aApprox - bApprox
  })
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
]

function pad(value) {
  return String(value).padStart(2, '0')
}

export function previewDateLabel({ precision, year, month, day, approximate }) {
  if (precision === 'unknown' || !year) return 'Unknown date'
  if (precision === 'decade') return `${Math.floor(Number(year) / 10) * 10}s`
  if (precision === 'year' || precision === 'circa') {
    return approximate || precision === 'circa'
      ? `around ${year}`
      : String(year)
  }
  if (precision === 'month') {
    const name = MONTHS[Number(month) - 1] || ''
    return `${name} ${year}`.trim()
  }
  const monthName = MONTHS[Number(month) - 1]
  if (!monthName || !day) return 'Unknown date'
  return `${Number(day)} ${monthName} ${year}`
}

export function datePayload(draft) {
  if (draft.precision === 'unknown') {
    return {
      date_precision: 'unknown',
      date_approximate: false
    }
  }
  const year = Number(draft.year)
  const month = Number(draft.month) || 1
  const day = Number(draft.day) || 1
  if (draft.precision === 'decade') {
    const decade = Math.floor(year / 10) * 10
    return {
      date_precision: 'decade',
      date_approximate: false,
      decade,
      year: decade
    }
  }
  if (draft.precision === 'year' || draft.precision === 'circa') {
    const approximate =
      Boolean(draft.approximate) || draft.precision === 'circa'
    return {
      date_precision: approximate ? 'circa' : 'year',
      date_approximate: approximate,
      year
    }
  }
  if (draft.precision === 'month') {
    return {
      date_precision: 'month',
      date_approximate: false,
      year,
      month
    }
  }
  return {
    date_precision: 'day',
    date_approximate: false,
    year,
    month,
    day,
    date: `${year}-${pad(month)}-${pad(day)}`
  }
}

export function dateOptimistic(draft) {
  const label = previewDateLabel(draft)
  const payload = datePayload(draft)
  if (payload.date_precision === 'unknown') {
    return {
      ...payload,
      date_label: label,
      date_source: 'manual',
      taken_start: null,
      taken_end: null
    }
  }
  const year = Number(draft.year)
  const month = Number(draft.month) || 1
  const day = Number(draft.day) || 1
  let start
  let end
  if (payload.date_precision === 'decade') {
    const decade = Math.floor(year / 10) * 10
    start = `${decade}-01-01`
    end = `${decade + 9}-12-31`
  } else if (payload.date_precision === 'circa') {
    start = `${year - 1}-01-01`
    end = `${year + 1}-12-31`
  } else if (payload.date_precision === 'year') {
    start = `${year}-01-01`
    end = `${year}-12-31`
  } else if (payload.date_precision === 'month') {
    const last = new Date(year, month, 0).getDate()
    start = `${year}-${pad(month)}-01`
    end = `${year}-${pad(month)}-${pad(last)}`
  } else {
    start = `${year}-${pad(month)}-${pad(day)}`
    end = start
  }
  return {
    ...payload,
    date_label: label,
    date_source: 'manual',
    taken_start: start,
    taken_end: end
  }
}

export function photoDateLabel(photo) {
  if (photo?.date_label) return photo.date_label
  if (photo?.date_precision === 'unknown') return 'Undated'
  const raw = photoDate(photo)
  if (!raw) return 'Undated'
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return String(raw)
  const label = date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  return photo?.date_approximate ? `around ${label}` : label
}

export function dateSourceLabel(photo) {
  if (photo?.date_source === 'manual') return 'set by hand'
  if (photo?.date_source === 'exif') return 'from photo'
  return ''
}

function groupKey(photo, density) {
  const precision = photo?.date_precision
  if (precision === 'unknown' || (!photoDate(photo) && !photo?.date_label)) {
    return 'Undated'
  }
  const year = photoYear(photo)
  if (year == null) return 'Undated'
  if (density === 'years') return String(year)
  if (isApproximateDate(photo) && precision !== 'month') return String(year)
  const raw = photoDate(photo)
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return String(year)
  if (density === 'months' || precision === 'month') {
    return date.toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric'
    })
  }
  if (density === 'all') {
    return date.toLocaleDateString(undefined, {
      day: 'numeric',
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
  for (const photo of sortPhotosNewest(photos)) {
    const key = groupKey(photo, density)
    if (!index.has(key)) {
      const group = {
        key,
        label: key,
        photos: [],
        places: new Set(),
        sortTime: photoSortTime(photo) || 0
      }
      index.set(key, group)
      groups.push(group)
    }
    const group = index.get(key)
    group.photos.push(photo)
    const place = photo?.place?.name || photo?.place_name
    if (place) group.places.add(place)
  }
  groups.sort((a, b) => {
    if (a.key === 'Undated') return 1
    if (b.key === 'Undated') return -1
    return b.sortTime - a.sortTime
  })
  return groups.map(group => ({
    ...group,
    photos: sortPhotosNewest(group.photos),
    count: group.photos.length,
    cover: group.photos[0] || null,
    subtitle: [
      group.places.size ? [...group.places].slice(0, 2).join(', ') : '',
      group.photos.length === 1 ? '1 photo' : `${group.photos.length} photos`
    ]
      .filter(Boolean)
      .join(' · ')
  }))
}

export function librarySummaryLine(photos) {
  const years = photos.map(photoYear).filter(year => year != null)
  const count = photos.length
  const noun = count === 1 ? 'Photo' : 'Photos'
  if (!years.length) return `${count} ${noun}`
  const min = Math.min(...years)
  const max = Math.max(...years)
  return min === max
    ? `${count} ${noun}, ${min}`
    : `${count} ${noun}, ${min}–${max}`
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
  if (density === 'years') return 1
  if (density === 'months') {
    if (width >= 1024) return 3
    if (width >= 820) return 2
    return 1
  }
  if (width >= 1440) return 8
  if (width >= 1024) return 6
  if (width >= 820) return 5
  return 3
}

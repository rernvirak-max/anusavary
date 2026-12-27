import { photoDate, photoYear } from '@/utils/photos'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function monthKeyFromDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function parseMonthKey(monthKey) {
  const [year, month] = String(monthKey || '')
    .split('-')
    .map(Number)
  if (!year || !month) {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() + 1 }
  }
  return { year, month }
}

export function shiftMonthKey(monthKey, delta) {
  const { year, month } = parseMonthKey(monthKey)
  const date = new Date(year, month - 1 + delta, 1)
  return monthKeyFromDate(date)
}

export function monthLabel(monthKey) {
  const { year, month } = parseMonthKey(monthKey)
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: 'long'
  })
}

export function dayKey(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function photoDayKey(photo) {
  const raw = photoDate(photo)
  if (!raw) return ''
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return ''
  if (photo?.date_precision && photo.date_precision !== 'day') return ''
  return dayKey(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

export function daysWithPhotos(photos) {
  const map = new Map()
  for (const photo of photos) {
    const key = photoDayKey(photo)
    if (!key) continue
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(photo)
  }
  return map
}

export function buildDateStripDays(monthKey, photos, { pad = 10 } = {}) {
  const { year, month } = parseMonthKey(monthKey)
  const daysInMonth = new Date(year, month, 0).getDate()
  const byDay = daysWithPhotos(photos)
  const today = new Date()
  const todayKey = dayKey(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
  )

  const all = []
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = dayKey(year, month, day)
    const date = new Date(year, month - 1, day)
    all.push({
      key,
      date: day,
      weekday: WEEKDAYS[date.getDay()],
      hasPhotos: byDay.has(key),
      count: byDay.get(key)?.length || 0,
      isToday: key === todayKey
    })
  }

  const withPhotos = all.filter(day => day.hasPhotos)
  if (withPhotos.length >= 3) {
    const start = Math.max(0, withPhotos[0].date - 2)
    const end = Math.min(
      daysInMonth,
      withPhotos[withPhotos.length - 1].date + 2
    )
    return all.slice(start - 1, end)
  }

  const focus =
    all.find(day => day.isToday)?.date ||
    withPhotos[0]?.date ||
    Math.min(daysInMonth, today.getDate())
  const start = Math.max(1, focus - Math.floor(pad / 2))
  const end = Math.min(daysInMonth, start + pad - 1)
  return all.slice(start - 1, end)
}

export function featuredMemory(photos) {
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
  if (onThisDay[0]) {
    return {
      title: 'On this day',
      subtitle: `${onThisDay.length} memory${onThisDay.length === 1 ? '' : 'ies'}`,
      photo: onThisDay[0],
      count: onThisDay.length
    }
  }
  const dated = photos.find(photo => photoYear(photo) != null)
  if (dated) {
    return {
      title: 'Featured memory',
      subtitle: 'From your archive',
      photo: dated,
      count: 1
    }
  }
  if (photos[0]) {
    return {
      title: 'Latest upload',
      subtitle: 'From your archive',
      photo: photos[0],
      count: 1
    }
  }
  return null
}

export function filterPhotosByDay(photos, selectedKey) {
  if (!selectedKey) return photos
  return photos.filter(photo => photoDayKey(photo) === selectedKey)
}

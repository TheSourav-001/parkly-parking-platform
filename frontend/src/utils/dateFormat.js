export const DHAKA_TIMEZONE = 'Asia/Dhaka'

export function formatDhakaDateTime(value, options = {}) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    timeZone: DHAKA_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...options,
  }).format(date)
}

export function formatDhakaDate(value) {
  return formatDhakaDateTime(value, { hour: undefined, minute: undefined })
}


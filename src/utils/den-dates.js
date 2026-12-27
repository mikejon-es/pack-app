const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
const WEEKDAY_PATTERN = /\b(sun|mon|tue|wed|thu|fri|sat)/i
const ORDINAL_PATTERN = /\b(1st|2nd|3rd|4th|last)\b/gi

const pad = (n) => String(n).padStart(2, "0")
const toKey = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`

// Accepts 2027-01-13, 1/13/2027 or 1/13/27, separated by commas, semicolons or new lines
const parseSkipDates = (skip) =>
  (skip || "")
    .split(/[,;\n]/)
    .map((value) => value.trim())
    .map((value) => {
      const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/)
      if (iso) return toKey(iso[1], iso[2], iso[3])
      const us = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/)
      if (us) return toKey(us[3].length === 2 ? `20${us[3]}` : us[3], us[1], us[2])
      return null
    })
    .filter(Boolean)

// Today's date in Eastern time as YYYY-MM-DD
export const easternToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)

// Lists the dates (YYYY-MM-DD) matching a pattern such as "2nd Wednesday", from
// `today` through `until`. Returns an empty list if the pattern isn't understood.
export const upcomingMeetings = (pattern, today, until, skip) => {
  const weekdayMatch = (pattern || "").match(WEEKDAY_PATTERN)
  const ordinals = ((pattern || "").match(ORDINAL_PATTERN) || []).map((o) => o.toLowerCase())
  if (!weekdayMatch || ordinals.length === 0) return []

  const weekday = WEEKDAYS.indexOf(weekdayMatch[1].toLowerCase())
  const skipped = parseSkipDates(skip)
  const [startYear, startMonth] = today.split("-").map(Number)
  const [endYear, endMonth] = until.split("-").map(Number)
  const monthCount = (endYear - startYear) * 12 + endMonth - startMonth + 1
  const dates = []

  for (let i = 0; i < monthCount; i++) {
    const y = startYear + Math.floor((startMonth - 1 + i) / 12)
    const m = ((startMonth - 1 + i) % 12) + 1
    const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
    const first = 1 + ((weekday - firstWeekday + 7) % 7)
    const last = first + 7 * Math.floor((daysInMonth - first) / 7)

    ordinals
      .map((o) => (o === "last" ? last : first + 7 * (parseInt(o, 10) - 1)))
      .sort((a, b) => a - b)
      .map((day) => toKey(y, m, day))
      .filter((key) => key >= today && key <= until && !skipped.includes(key))
      .forEach((key) => dates.push(key))
  }
  return dates
}

export const formatMeeting = (key) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${key}T00:00:00Z`))

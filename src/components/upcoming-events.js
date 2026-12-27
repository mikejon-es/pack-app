import React, { useState, useEffect } from "react"
import { Link } from "gatsby"

const MAX_EVENTS = 4
const timeZone = "America/New_York"

// Always format in Eastern time, no matter where the site is built or viewed
const monthFormat = new Intl.DateTimeFormat("en-US", { timeZone, month: "short" })
const dayFormat = new Intl.DateTimeFormat("en-US", { timeZone, day: "numeric" })
const timeFormat = new Intl.DateTimeFormat("en-US", {
  timeZone,
  weekday: "short",
  hour: "numeric",
  minute: "2-digit",
})
// en-CA gives YYYY-MM-DD, which compares correctly as a string
const dateKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

const hasLocation = (location) =>
  location && !["TBD", "None", "Location was not specified", "Scheduled Event Area"].includes(location)

const UpcomingEvents = ({ events }) => {
  const [today, setToday] = useState(null)

  // The site is static, so hide events that have passed since the last build
  useEffect(() => {
    setToday(dateKeyFormat.format(new Date()))
  }, [])

  const upcoming = events
    .filter((event) => !today || dateKeyFormat.format(new Date(event.startDate)) >= today)
    .slice(0, MAX_EVENTS)

  if (upcoming.length === 0) return null

  return (
    <section
      aria-labelledby="coming-up"
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.06)",
        borderLeft: "5px solid #F2A900",
        borderRadius: "16px",
        padding: "16px",
        marginBottom: "24px",
        boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <h2 id="coming-up" style={{ fontSize: "16px", fontWeight: "700", color: "#F2A900", margin: 0 }}>
          Coming Up
        </h2>
        <Link to="/calendar/" style={{ fontSize: "13px", fontWeight: "600", color: "#F2A900" }}>
          Full calendar
        </Link>
      </div>

      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {upcoming.map((event) => {
          const date = new Date(event.startDate)
          return (
            <li key={event.id}>
              <Link
                to={`/calendar/#event-${event.id}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  paddingTop: "14px",
                  color: "inherit",
                  textDecoration: "none",
                }}
              >
                <div style={{ width: "44px", marginRight: "12px", flexShrink: 0, textAlign: "center" }}>
                  <div style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", color: "#F2A900" }}>
                    {monthFormat.format(date)}
                  </div>
                  <div style={{ fontSize: "20px", fontWeight: "800", lineHeight: "1.1" }}>
                    {dayFormat.format(date)}
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "15px", fontWeight: "600" }}>{event.summary}</div>
                  <div style={{ fontSize: "13px", opacity: 0.7, marginTop: "2px", overflowWrap: "anywhere" }}>
                    {timeFormat.format(date)}
                    {hasLocation(event.location) && ` • ${event.location}`}
                  </div>
                </div>
                <span aria-hidden="true" style={{ marginLeft: "8px", fontSize: "20px", color: "#F2A900" }}>›</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default UpcomingEvents

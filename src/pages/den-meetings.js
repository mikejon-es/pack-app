import React, { useState, useEffect } from "react"
import { graphql, Link } from "gatsby"
import BuildFooter from "../components/build-footer"
import { easternToday, formatMeeting, upcomingMeetings } from "../utils/den-dates"

// Last day of den meetings for the 2026-2027 scouting year
const SEASON_END = "2027-05-31"

// Turn the sheet's contact value into a tappable link when it is an email, phone or URL
const contactHref = (contact) => {
  if (/^https?:\/\//i.test(contact)) return contact
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return `mailto:${contact}`
  if (/^\+?[\d\s().-]+$/.test(contact) && contact.replace(/\D/g, "").length >= 10) {
    return `tel:${contact.replace(/[^\d+]/g, "")}`
  }
  return null
}

const Contact = ({ contact }) => {
  const href = contactHref(contact)
  if (!href) return contact
  return (
    <a href={href} style={{ color: "#F2A900", overflowWrap: "anywhere" }}>
      {contact.replace(/^https?:\/\//i, "")}
    </a>
  )
}

const Detail = ({ label, children }) => (
  <div style={{ marginTop: "12px" }}>
    <dt style={{ fontSize: "12px", opacity: 0.7 }}>{label}</dt>
    <dd style={{ fontSize: "15px", lineHeight: "1.6", margin: 0 }}>{children}</dd>
  </div>
)

const DenCard = ({ den, today }) => {
  const [open, setOpen] = useState(false)
  const dates = today ? upcomingMeetings(den.day, today, SEASON_END, den.skip) : []
  const next = dates[0]
  const schedule = [den.day, den.time].filter(Boolean).join(" • ")
  const contacts = den.contact.split(/[,;\n]/).map((c) => c.trim()).filter(Boolean)

  return (
    <li style={{
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      borderRadius: "16px",
      marginBottom: "16px",
      borderLeft: "5px solid #F2A900",
      boxShadow: "0 4px 6px rgba(0,0,0,0.1)"
    }}>
      <details onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary style={{ display: "flex", alignItems: "center", padding: "16px", cursor: "pointer", listStyle: "none" }}>
          {den.logourl && (
            <img
              src={den.logourl}
              alt=""
              style={{ width: "56px", height: "56px", objectFit: "contain", marginRight: "16px", flexShrink: 0 }}
            />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 style={{ fontSize: "16px", fontWeight: "600", margin: 0 }}>
              {den.den}
              {den.grade && (
                <span style={{ fontSize: "13px", fontWeight: "400", opacity: 0.7 }}> • {den.grade}</span>
              )}
            </h2>
            <div style={{ fontSize: "14px", color: "#F2A900", marginTop: "4px" }}>
              {next
                ? `Next: ${next === today ? "Today" : formatMeeting(next)}${den.time && ` • ${den.time}`}`
                : schedule}
            </div>
          </div>
          <span
            aria-hidden="true"
            style={{
              marginLeft: "12px",
              fontSize: "22px",
              color: "#F2A900",
              transform: open ? "rotate(90deg)" : "none",
              transition: "transform 0.2s ease-in-out"
            }}
          >
            ›
          </span>
        </summary>

        <dl style={{ margin: "0 16px", padding: "0 0 16px 0", borderTop: "1px solid rgba(255,255,255,0.1)" }}>
          {schedule && <Detail label="Regular schedule">{schedule}</Detail>}
          {dates.length > 0 && (
            <Detail label="Upcoming meetings">
              {dates.map((date) => <div key={date}>{date === today ? "Today" : formatMeeting(date)}</div>)}
            </Detail>
          )}
          {den.location && <Detail label="Location">{den.location}</Detail>}
          {den.leader && <Detail label="Den leader">{den.leader}</Detail>}
          {contacts.length > 0 && (
            <Detail label="Contact">
              {contacts.map((contact) => (
                <div key={contact}><Contact contact={contact} /></div>
              ))}
            </Detail>
          )}
        </dl>
      </details>
    </li>
  )
}

const DenMeetingsPage = ({ data }) => {
  const [today, setToday] = useState(null)

  // Worked out in the browser so the next meeting stays current between builds
  useEffect(() => {
    setToday(easternToday())
  }, [])

  return (
  <div style={{
    backgroundColor: "#0C2340", // Cub Scout Deep Blue
    minHeight: "100vh",
    color: "#FFFFFF",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    // Padding for iOS safe areas
    paddingTop: "calc(24px + env(safe-area-inset-top))",
    paddingBottom: "calc(40px + env(safe-area-inset-bottom))",
    paddingLeft: "calc(16px + env(safe-area-inset-left))",
    paddingRight: "calc(16px + env(safe-area-inset-right))"
  }}>
    <nav style={{ width: "100%", maxWidth: "420px", marginBottom: "16px" }}>
      <Link to="/" style={{ color: "#F2A900", textDecoration: "none", fontSize: "14px", fontWeight: "600" }}>
        ← Back to Dashboard
      </Link>
    </nav>

    <header style={{ textAlign: "center", marginBottom: "32px" }}>
      <h1 style={{ fontSize: "26px", fontWeight: "800", color: "#F2A900", margin: "0 0 4px 0" }}>
        Den Meetings
      </h1>
      <p style={{ fontSize: "13px", opacity: 0.7, margin: 0 }}>Monthly schedule, 2026–2027</p>
    </header>

    <main style={{ width: "100%", maxWidth: "420px" }}>
      {data.allDen.nodes.length === 0 && (
        <p style={{ textAlign: "center", opacity: 0.5 }}>No den schedule available right now.</p>
      )}
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {data.allDen.nodes.map((den) => <DenCard key={den.id} den={den} today={today} />)}
      </ul>
    </main>

    <BuildFooter />
  </div>
  )
}

export const Head = () => (
  <>
    <title>Pack 121 Den Meetings</title>
    <style>{`summary::-webkit-details-marker { display: none; }`}</style>
    <html lang="en" style={{ backgroundColor: "#0C2340" }} />
    <body style={{ backgroundColor: "#0C2340", margin: 0, padding: 0 }} />

    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  </>
)

export const query = graphql`
  query {
    allDen(sort: { position: ASC }) {
      nodes {
        id
        den
        grade
        day
        time
        leader
        contact
        logourl
        location
        skip
      }
    }
  }
`

export default DenMeetingsPage

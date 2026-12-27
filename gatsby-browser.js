// Anonymous usage counts with GoatCounter (https://pack121.goatcounter.com).
// The standalone pages in static/ load the same script directly.
const ENDPOINT = "https://pack121.goatcounter.com/count"
const queue = []

const count = (vars) => {
  if (window.goatcounter?.count) {
    window.goatcounter.count(vars)
  } else {
    queue.push(vars) // Script hasn't loaded yet
  }
}

const countHomeScreenOpen = () => {
  const standalone =
    window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches
  if (!standalone) return
  try {
    if (sessionStorage.getItem("pack121_home_screen_counted")) return
    sessionStorage.setItem("pack121_home_screen_counted", "true")
  } catch (error) {
    return // Storage is blocked, so we can't avoid counting twice
  }
  count({ path: "home-screen-open", title: "Opened from home screen", event: true })
}

export const onClientEntry = () => {
  // Pages are counted in onRouteUpdate, since most page changes don't reload the app
  window.goatcounter = { no_onload: true }

  const script = document.createElement("script")
  script.async = true
  script.src = "https://gc.zgo.at/count.js"
  script.dataset.goatcounter = ENDPOINT
  script.onload = () => queue.splice(0).forEach((vars) => window.goatcounter.count(vars))
  document.head.appendChild(script)

  // Count taps on cards marked with data-track
  document.addEventListener("click", (event) => {
    const card = event.target.closest?.("[data-track]")
    if (card) count({ path: `tap: ${card.dataset.track}`, title: card.dataset.track, event: true })
  })

  countHomeScreenOpen()
}

export const onRouteUpdate = ({ location, prevLocation }) => {
  if (prevLocation?.pathname === location.pathname) return
  const vars = { path: location.pathname }
  if (prevLocation) vars.referrer = "" // Only the first page has an outside referrer
  // Let the new page set its title first
  setTimeout(() => count({ ...vars, title: document.title }), 100)
}

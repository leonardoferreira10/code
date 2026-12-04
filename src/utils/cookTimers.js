// US-32 (Cook Mode): pure helpers for the step timers (no Vue, no timers, no browser APIs).

const NUMBER = String.raw`(\d+(?:[.,]\d+)?)`
// "6 minutes", "10-12 mins", "1 to 2 hours", "1 hr"
const TIME = new RegExp(
  String.raw`${NUMBER}(?:\s*(?:-|–|to|or)\s*${NUMBER})?\s*(hours?|hrs?|minutes?|mins?)\b`,
  'i',
)
// The minutes that may follow the hours: "1 hour 30 minutes", "1 hour and 15 mins"
const EXTRA_MINUTES = new RegExp(String.raw`^\s*(?:and\s+)?${NUMBER}\s*(?:minutes?|mins?)\b`, 'i')

const toNumber = (text) => Number(String(text).replace(',', '.'))

// Minutes of the first time in a step ("for 6 minutes" gives 6), or 0 when there is none.
// In a range the larger number is used and hours are converted to minutes.
export function stepMinutes(step) {
  const text = String(step ?? '')
  const match = TIME.exec(text)
  if (!match) return 0
  const [whole, from, to, unit] = match
  const value = Math.max(toNumber(from), to ? toNumber(to) : 0)
  if (!/^h/i.test(unit)) return Math.round(value)
  const extra = EXTRA_MINUTES.exec(text.slice(match.index + whole.length))
  return Math.round(value * 60 + (extra ? toNumber(extra[1]) : 0))
}

// Time left as "m:ss" ("9:58"), or "h:mm:ss" from one hour.
export function formatRemaining(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = String(seconds % 60).padStart(2, '0')
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

// Name of a timer chip: the first highlighted ingredient of the step, or "Step N".
export function timerLabel(ingredients, stepNumber) {
  return ingredients.find((ingredient) => ingredient.inStep)?.name ?? `Step ${stepNumber}`
}

// Milliseconds left on a timer at the time `now`.
export function remainingMs(timer, now) {
  if (timer.state === 'done') return 0
  if (timer.state === 'paused') return timer.remainingMs
  return Math.max(0, timer.endsAt - now)
}

// Order of the chips: the timers that finished first, then the one that ends soonest.
export function sortTimers(timers, now) {
  const done = timers
    .filter((timer) => timer.state === 'done')
    .sort((a, b) => a.finishedAt - b.finishedAt)
  const counting = timers
    .filter((timer) => timer.state !== 'done')
    .sort((a, b) => remainingMs(a, now) - remainingMs(b, now))
  return [...done, ...counting]
}

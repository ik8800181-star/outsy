import type { Activity } from './types'
import { starterActivities } from './data'

const KEY = 'dayquest.activities.v1'

export function loadActivities(): Activity[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Activity[]
  } catch { /* use starter data if browser storage is unavailable */ }
  return starterActivities
}

export function saveActivities(items: Activity[]) {
  localStorage.setItem(KEY, JSON.stringify(items))
}

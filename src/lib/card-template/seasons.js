/**
 * Seasonal designs (#324 step 3): the app's Christmas designs are tiles in the card form's
 * Design tab in their season only. Out of it they are in the app's Christmas collection
 * (collections.js), which "More designs" opens. A card whose design is one of them keeps its
 * tile all year.
 */
import { BUILTIN_IDS } from './builtins.js'

/** each season by the prefix of its templates' ids: its first and its last day, every year */
export const SEASONS = Object.freeze({
    christmas: Object.freeze({ from: Object.freeze([12, 1]), until: Object.freeze([12, 26]) })
})

/** the season of an app template, or undefined for one of all year */
export const seasonOf = (id) => Object.keys(SEASONS).find((season) => id.startsWith(`${season}-`))

/**
 * @param {string} season a key of SEASONS
 * @param {Date} now
 */
export function inSeason(season, now) {
    const { from, until } = SEASONS[season]
    const day = (now.getMonth() + 1) * 100 + now.getDate()
    const first = from[0] * 100 + from[1]
    const last = until[0] * 100 + until[1]
    // a season over the turn of the year, such as December to January
    return first <= last ? day >= first && day <= last : day >= first || day <= last
}

/**
 * The app templates the Design tab offers as tiles: those of all year, those in their season,
 * and those the card has or had when the form opened (so that a tile does not go away under
 * the finger).
 *
 * @param {(string | undefined)[]} kept app templates offered whatever the day
 * @param {Date} [now]
 */
export function offeredBuiltins(kept = [], now = today()) {
    return BUILTIN_IDS.filter((id) => {
        const season = seasonOf(id)
        return !season || kept.includes(id) || inSeason(season, now)
    })
}

/** today; a build for the end-to-end tests can be given another day (decontact.e2e.today) */
export function today() {
    if (import.meta.env.VITE_E2E === 'true') {
        try {
            const day = localStorage.getItem('decontact.e2e.today')
            if (day) return new Date(`${day}T12:00:00`)
        } catch {
            // no storage: the real day
        }
    }
    return new Date()
}
